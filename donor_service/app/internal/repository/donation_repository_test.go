package repository

import (
	"context"
	"os"
	"sync"
	"testing"
	"time"

	"donor-service/app/internal/domain"
	"donor-service/app/internal/entity"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/schema"
)

// openTestDB connects to the PostgreSQL database in TEST_DATABASE_DSN. The
// tests add rows with new IDs and never delete anything.
func openTestDB(t *testing.T) *gorm.DB {
	t.Helper()

	dsn := os.Getenv("TEST_DATABASE_DSN")
	if dsn == "" {
		t.Skip("TEST_DATABASE_DSN is not set")
	}

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		NamingStrategy: schema.NamingStrategy{TablePrefix: "team_2."},
	})
	require.NoError(t, err)
	t.Cleanup(func() {
		if sqlDB, err := db.DB(); err == nil {
			_ = sqlDB.Close()
		}
	})

	require.NoError(t, db.Exec("CREATE SCHEMA IF NOT EXISTS team_2").Error)
	require.NoError(t, db.AutoMigrate(&entity.BloodRequest{}, &entity.Donation{}, &entity.DonorMatch{}))

	return db
}

func createBloodRequest(t *testing.T, db *gorm.DB, quantity int, status string) *entity.BloodRequest {
	t.Helper()

	req := &entity.BloodRequest{
		ID:          uuid.New(),
		RequesterID: uuid.New(),
		BloodType:   "A+",
		Quantity:    quantity,
		City:        "Bekasi",
		Status:      status,
		NeededAt:    time.Now().Add(time.Hour),
	}
	require.NoError(t, db.Create(req).Error)

	return req
}

func createDonation(t *testing.T, db *gorm.DB, bloodRequestID, donorMatchID uuid.UUID) *entity.Donation {
	t.Helper()

	donation := &entity.Donation{
		ID:             uuid.New(),
		BloodRequestID: bloodRequestID,
		DonorID:        uuid.New(),
		DonorMatchID:   donorMatchID,
		Status:         "pending",
	}
	require.NoError(t, db.Create(donation).Error)

	return donation
}

func requestStatus(t *testing.T, db *gorm.DB, id uuid.UUID) string {
	t.Helper()

	var req entity.BloodRequest
	require.NoError(t, db.First(&req, "id = ?", id).Error)

	return req.Status
}

func donationStatus(t *testing.T, db *gorm.DB, id uuid.UUID) string {
	t.Helper()

	var donation entity.Donation
	require.NoError(t, db.First(&donation, "id = ?", id).Error)

	return donation.Status
}

func TestDonationRepository_Complete_WaitsForQuantity(t *testing.T) {
	db := openTestDB(t)
	repo := NewDonationRepository(db)
	ctx := context.Background()
	req := createBloodRequest(t, db, 2, "pending")
	first := createDonation(t, db, req.ID, uuid.New())
	second := createDonation(t, db, req.ID, uuid.New())

	result, err := repo.Complete(ctx, first.ID, req.RequesterID, time.Now())
	require.NoError(t, err)
	assert.Equal(t, "completed", result.Status)
	assert.Equal(t, first.DonorID, result.DonorID)
	require.NotNil(t, result.ConfirmedBy)
	assert.Equal(t, req.RequesterID, *result.ConfirmedBy)
	assert.NotNil(t, result.DonationDate)
	assert.Equal(t, "pending", requestStatus(t, db, req.ID))

	_, err = repo.Complete(ctx, second.ID, req.RequesterID, time.Now())
	require.NoError(t, err)
	assert.Equal(t, "completed", requestStatus(t, db, req.ID))

	// Donasi tambahan tetap tercatat setelah permintaan selesai.
	extra := createDonation(t, db, req.ID, uuid.New())
	_, err = repo.Complete(ctx, extra.ID, req.RequesterID, time.Now())
	require.NoError(t, err)
	assert.Equal(t, "completed", requestStatus(t, db, req.ID))
}

func TestDonationRepository_Complete_CountsOneDonationPerMatch(t *testing.T) {
	db := openTestDB(t)
	repo := NewDonationRepository(db)
	req := createBloodRequest(t, db, 2, "pending")
	matchID := uuid.New()

	for range 2 {
		donation := createDonation(t, db, req.ID, matchID)
		_, err := repo.Complete(context.Background(), donation.ID, req.RequesterID, time.Now())
		require.NoError(t, err)
	}

	assert.Equal(t, "pending", requestStatus(t, db, req.ID))
}

func TestDonationRepository_Complete_Rejections(t *testing.T) {
	db := openTestDB(t)
	repo := NewDonationRepository(db)
	ctx := context.Background()

	t.Run("unknown donation", func(t *testing.T) {
		_, err := repo.Complete(ctx, uuid.New(), uuid.New(), time.Now())
		assert.ErrorIs(t, err, domain.ErrDonationNotFound)
	})

	t.Run("other requester", func(t *testing.T) {
		req := createBloodRequest(t, db, 1, "pending")
		donation := createDonation(t, db, req.ID, uuid.New())

		_, err := repo.Complete(ctx, donation.ID, uuid.New(), time.Now())
		assert.ErrorIs(t, err, domain.ErrBloodReqNotFound)
		assert.Equal(t, "pending", donationStatus(t, db, donation.ID))
	})

	t.Run("cancelled request", func(t *testing.T) {
		req := createBloodRequest(t, db, 1, "cancelled")
		donation := createDonation(t, db, req.ID, uuid.New())

		_, err := repo.Complete(ctx, donation.ID, req.RequesterID, time.Now())
		assert.ErrorIs(t, err, domain.ErrBloodReqCancelled)
		assert.Equal(t, "pending", donationStatus(t, db, donation.ID))
	})

	t.Run("already completed", func(t *testing.T) {
		req := createBloodRequest(t, db, 2, "pending")
		donation := createDonation(t, db, req.ID, uuid.New())

		_, err := repo.Complete(ctx, donation.ID, req.RequesterID, time.Now())
		require.NoError(t, err)
		_, err = repo.Complete(ctx, donation.ID, req.RequesterID, time.Now())
		assert.ErrorIs(t, err, domain.ErrInvalidDonationStatus)
	})
}

// Jika permintaan darah gagal diperbarui, donasi harus kembali pending.
func TestDonationRepository_Complete_RollsBack(t *testing.T) {
	db := openTestDB(t)
	req := createBloodRequest(t, db, 1, "pending")
	donation := createDonation(t, db, req.ID, uuid.New())

	failing := openTestDB(t)
	require.NoError(t, failing.Callback().Update().Before("gorm:update").Register("test:fail_request", func(tx *gorm.DB) {
		if tx.Statement.Schema != nil && tx.Statement.Schema.Name == "BloodRequest" {
			_ = tx.AddError(assert.AnError)
		}
	}))

	_, err := NewDonationRepository(failing).Complete(context.Background(), donation.ID, req.RequesterID, time.Now())
	assert.ErrorIs(t, err, assert.AnError)
	assert.Equal(t, "pending", donationStatus(t, db, donation.ID))
	assert.Equal(t, "pending", requestStatus(t, db, req.ID))
}

func TestDonationRepository_Complete_Concurrent(t *testing.T) {
	db := openTestDB(t)
	repo := NewDonationRepository(db)

	for range 10 {
		req := createBloodRequest(t, db, 2, "pending")
		donations := []*entity.Donation{
			createDonation(t, db, req.ID, uuid.New()),
			createDonation(t, db, req.ID, uuid.New()),
		}

		errs := make([]error, len(donations))
		var wg sync.WaitGroup
		for i, donation := range donations {
			wg.Go(func() {
				_, errs[i] = repo.Complete(context.Background(), donation.ID, req.RequesterID, time.Now())
			})
		}
		wg.Wait()

		require.NoError(t, errs[0])
		require.NoError(t, errs[1])
		require.Equal(t, "completed", requestStatus(t, db, req.ID))
	}
}

func TestDonationRepository_Create(t *testing.T) {
	db := openTestDB(t)
	repo := NewDonationRepository(db)
	newDonation := func(bloodRequestID uuid.UUID) *entity.Donation {
		return &entity.Donation{
			ID:             uuid.New(),
			BloodRequestID: bloodRequestID,
			DonorID:        uuid.New(),
			DonorMatchID:   uuid.New(),
			Status:         "pending",
		}
	}

	t.Run("one donation per match, also when called at the same time", func(t *testing.T) {
		req := createBloodRequest(t, db, 1, "pending")
		first := newDonation(req.ID)
		second := *first
		second.ID = uuid.New()

		errs := make([]error, 2)
		var wg sync.WaitGroup
		for i, donation := range []*entity.Donation{first, &second} {
			wg.Go(func() { errs[i] = repo.Create(context.Background(), donation) })
		}
		wg.Wait()

		assert.ElementsMatch(t, []error{nil, domain.ErrDonationExists}, errs)
	})

	t.Run("cancelled request", func(t *testing.T) {
		req := createBloodRequest(t, db, 1, "cancelled")
		assert.ErrorIs(t, repo.Create(context.Background(), newDonation(req.ID)), domain.ErrBloodReqCancelled)
	})
}

package repository

import (
	"context"
	"sync"
	"testing"
	"time"

	"donor-service/app/internal/domain"
	"donor-service/app/internal/entity"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

func createMatch(t *testing.T, db *gorm.DB, bloodRequestID uuid.UUID, status string) *entity.DonorMatch {
	t.Helper()

	match := &entity.DonorMatch{
		ID:             uuid.New(),
		BloodRequestID: bloodRequestID,
		DonorID:        uuid.New(),
		Status:         status,
	}
	require.NoError(t, db.Create(match).Error)

	return match
}

func matchStatus(t *testing.T, db *gorm.DB, id uuid.UUID) string {
	t.Helper()

	var match entity.DonorMatch
	require.NoError(t, db.First(&match, "id = ?", id).Error)

	return match.Status
}

func donationsOf(t *testing.T, db *gorm.DB, bloodRequestID uuid.UUID) []entity.Donation {
	t.Helper()

	var donations []entity.Donation
	require.NoError(t, db.Find(&donations, "blood_request_id = ?", bloodRequestID).Error)

	return donations
}

func TestDonorMatchRepository_Accept(t *testing.T) {
	db := openTestDB(t)
	req := createBloodRequest(t, db, 1, "pending")
	match := createMatch(t, db, req.ID, "invited")

	accepted, err := NewDonorMatchRepository(db).Accept(context.Background(), match.ID, 5.23)

	require.NoError(t, err)
	assert.Equal(t, "accepted", accepted.Status)
	assert.Equal(t, 5.23, accepted.DistanceKM)
	assert.Equal(t, "accepted", matchStatus(t, db, match.ID))

	donations := donationsOf(t, db, req.ID)
	require.Len(t, donations, 1)
	assert.Equal(t, match.ID, donations[0].DonorMatchID)
	assert.Equal(t, match.DonorID, donations[0].DonorID)
	assert.Equal(t, "pending", donations[0].Status)
}

func TestDonorMatchRepository_Accept_Rejections(t *testing.T) {
	db := openTestDB(t)
	repo := NewDonorMatchRepository(db)

	tests := map[string]struct {
		requestStatus string
		matchStatus   string
		expected      error
	}{
		"cancelled request": {"cancelled", "invited", domain.ErrBloodReqCancelled},
		"completed request": {"completed", "invited", domain.ErrBloodRequestFulfilled},
		"not invited yet":   {"pending", "matched", domain.ErrInvalidMatchStatus},
		"already declined":  {"pending", "declined", domain.ErrInvalidMatchStatus},
	}
	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			req := createBloodRequest(t, db, 1, test.requestStatus)
			match := createMatch(t, db, req.ID, test.matchStatus)

			_, err := repo.Accept(context.Background(), match.ID, 1)

			assert.ErrorIs(t, err, test.expected)
			assert.Equal(t, test.matchStatus, matchStatus(t, db, match.ID))
			assert.Empty(t, donationsOf(t, db, req.ID))
		})
	}

	t.Run("unknown match", func(t *testing.T) {
		_, err := repo.Accept(context.Background(), uuid.New(), 1)
		assert.ErrorIs(t, err, domain.ErrDonorMatchNotFound)
	})
}

func TestDonorMatchRepository_Accept_ConcurrentDonorsStayWithinQuantity(t *testing.T) {
	db := openTestDB(t)
	repo := NewDonorMatchRepository(db)

	for range 10 {
		req := createBloodRequest(t, db, 2, "pending")
		errs := make([]error, 5)
		var wg sync.WaitGroup
		for i := range errs {
			match := createMatch(t, db, req.ID, "invited")
			wg.Go(func() { _, errs[i] = repo.Accept(context.Background(), match.ID, 1) })
		}
		wg.Wait()

		succeeded := 0
		for _, err := range errs {
			if err == nil {
				succeeded++
				continue
			}
			require.ErrorIs(t, err, domain.ErrBloodRequestFulfilled)
		}
		require.Equal(t, 2, succeeded)
		require.Len(t, donationsOf(t, db, req.ID), 2)
	}
}

func TestDonorMatchRepository_Accept_WhileCancelling(t *testing.T) {
	db := openTestDB(t)
	repo := NewDonorMatchRepository(db)
	ctx := context.Background()

	// Holds the blood request as an unfinished cancellation would.
	req := createBloodRequest(t, db, 1, "pending")
	match := createMatch(t, db, req.ID, "invited")
	tx := db.Begin()
	require.NoError(t, tx.Error)
	defer tx.Rollback()
	require.NoError(t, NewBloodRequestRepository(tx).Cancel(ctx, req.RequesterID, req.ID))

	result := make(chan error, 1)
	go func() {
		_, err := repo.Accept(ctx, match.ID, 1)
		result <- err
	}()
	// Long enough for Accept to reach the lock and wait there.
	time.Sleep(100 * time.Millisecond)
	require.NoError(t, tx.Commit().Error)

	assert.ErrorIs(t, <-result, domain.ErrBloodReqCancelled)
	assert.Equal(t, "invited", matchStatus(t, db, match.ID))
	assert.Empty(t, donationsOf(t, db, req.ID))
}

func TestDonorMatchRepository_UpdateStatus_KeepsNewerStatus(t *testing.T) {
	db := openTestDB(t)
	req := createBloodRequest(t, db, 1, "pending")
	match := createMatch(t, db, req.ID, "accepted")

	err := NewDonorMatchRepository(db).UpdateStatus(context.Background(), match.ID, "invited", "declined")

	assert.ErrorIs(t, err, domain.ErrInvalidMatchStatus)
	assert.Equal(t, "accepted", matchStatus(t, db, match.ID))
}

package repository

import (
	"context"
	"testing"

	"donor-service/app/internal/domain"
	"donor-service/app/internal/entity"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// Job pencocokan yang berjalan dua kali tidak boleh membuat duplikat atau
// mengubah match yang sudah ada.
func TestBloodRequestRepository_CreateMatches_IsIdempotent(t *testing.T) {
	db := openTestDB(t)
	repo := NewBloodRequestRepository(db)
	ctx := context.Background()
	req := createBloodRequest(t, db, 1, "pending")
	donors := []entity.DonorProfile{{ID: uuid.New()}, {ID: uuid.New()}}

	require.NoError(t, repo.CreateMatches(ctx, req.ID, donors[:1]))
	require.NoError(t, NewDonorMatchRepository(db).UpdateStatus(ctx, mustMatches(t, repo, req.ID)[0].ID, "matched", "accepted"))
	require.NoError(t, repo.CreateMatches(ctx, req.ID, donors))

	statuses := map[uuid.UUID]string{}
	for _, match := range mustMatches(t, repo, req.ID) {
		statuses[match.DonorID] = match.Status
	}
	assert.Equal(t, map[uuid.UUID]string{donors[0].ID: "accepted", donors[1].ID: "matched"}, statuses)
}

// Pendonor baru melihat match setelah requester mengundangnya.
func TestDonorMatchRepository_GetByDonorID_HidesMatchesNotInvited(t *testing.T) {
	db := openTestDB(t)
	matchRepo := NewDonorMatchRepository(db)
	bloodReqRepo := NewBloodRequestRepository(db)
	ctx := context.Background()
	req := createBloodRequest(t, db, 1, "pending")
	donorID := uuid.New()
	require.NoError(t, bloodReqRepo.CreateMatches(ctx, req.ID, []entity.DonorProfile{{ID: donorID}}))

	visible, err := matchRepo.GetByDonorID(ctx, donorID)
	require.NoError(t, err)
	assert.Empty(t, visible)

	require.NoError(t, matchRepo.UpdateStatus(ctx, mustMatches(t, bloodReqRepo, req.ID)[0].ID, "matched", "invited"))

	visible, err = matchRepo.GetByDonorID(ctx, donorID)
	require.NoError(t, err)
	require.Len(t, visible, 1)
	assert.Equal(t, "invited", visible[0].Status)
}

func mustMatches(
	t *testing.T,
	repo domain.BloodRequestRepository,
	bloodRequestID uuid.UUID,
) []entity.DonorMatch {
	t.Helper()

	matches, err := repo.GetMatches(context.Background(), bloodRequestID)
	require.NoError(t, err)

	return matches
}

func TestAutoMigrate_CreatesIndexes(t *testing.T) {
	db := openTestDB(t)

	var names []string
	require.NoError(t, db.Raw("SELECT indexname FROM pg_indexes WHERE schemaname = 'team_2'").Scan(&names).Error)

	assert.Subset(t, names, []string{
		"idx_blood_request_donor",
		"idx_blood_requests_status_type_city",
		"idx_donor_matches_request_status",
		"idx_donor_matches_donor",
		"idx_donations_request_status",
	})
}

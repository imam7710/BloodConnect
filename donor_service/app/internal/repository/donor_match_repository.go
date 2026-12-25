package repository

import (
	"context"
	"errors"

	"donor-service/app/internal/domain"
	"donor-service/app/internal/entity"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type donorMatchRepository struct {
	db *gorm.DB
}

func NewDonorMatchRepository(db *gorm.DB) domain.DonorMatchRepository {
	return &donorMatchRepository{
		db: db,
	}
}

func (r *donorMatchRepository) GetByID(
	ctx context.Context,
	id uuid.UUID,
) (*entity.DonorMatch, error) {
	var donorMatch entity.DonorMatch

	if err := r.db.
		WithContext(ctx).
		Where("id = ?", id).
		First(&donorMatch).Error; err != nil {

		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrDonorMatchNotFound
		}

		return nil, err
	}

	return &donorMatch, nil
}

func (r *donorMatchRepository) GetByBloodRequestAndDonor(
	ctx context.Context,
	bloodRequestID uuid.UUID,
	donorID uuid.UUID,
) (*entity.DonorMatch, error) {
	var donorMatch entity.DonorMatch

	if err := r.db.
		WithContext(ctx).
		Where(
			"blood_request_id = ? AND donor_id = ?",
			bloodRequestID,
			donorID,
		).
		First(&donorMatch).Error; err != nil {

		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrDonorMatchNotFound
		}

		return nil, err
	}

	return &donorMatch, nil
}

func (r *donorMatchRepository) UpdateStatus(
	ctx context.Context,
	id uuid.UUID,
	from string,
	to string,
) error {
	result := r.db.
		WithContext(ctx).
		Model(&entity.DonorMatch{}).
		Where("id = ? AND status = ?", id, from).
		Update("status", to)
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return domain.ErrInvalidMatchStatus
	}

	return nil
}

func (r *donorMatchRepository) Accept(
	ctx context.Context,
	id uuid.UUID,
	distanceKM float64,
) (*entity.DonorMatch, error) {
	var donorMatch entity.DonorMatch

	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("id = ?", id).First(&donorMatch).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrDonorMatchNotFound
			}
			return err
		}

		// Locking the blood request makes accepting and cancelling take turns,
		// so the count below cannot go stale before the match is updated.
		var bloodReq entity.BloodRequest
		if err := tx.
			Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("id = ?", donorMatch.BloodRequestID).
			First(&bloodReq).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrBloodReqNotFound
			}
			return err
		}

		if err := domain.CheckRequestOpen(bloodReq.Status); err != nil {
			return err
		}

		accepted, err := countAccepted(tx, bloodReq.ID)
		if err != nil {
			return err
		}
		if accepted >= int64(bloodReq.Quantity) {
			return domain.ErrBloodRequestFulfilled
		}

		result := tx.
			Model(&donorMatch).
			Clauses(clause.Returning{}).
			Where("status = ?", "invited").
			Updates(map[string]any{
				"status":      "accepted",
				"distance_km": distanceKM,
			})
		if result.Error != nil {
			return result.Error
		}
		if result.RowsAffected == 0 {
			return domain.ErrInvalidMatchStatus
		}

		return tx.Create(&entity.Donation{
			ID:             uuid.New(),
			BloodRequestID: donorMatch.BloodRequestID,
			DonorID:        donorMatch.DonorID,
			DonorMatchID:   donorMatch.ID,
			Status:         "pending",
		}).Error
	})
	if err != nil {
		return nil, err
	}

	return &donorMatch, nil
}

func (r *donorMatchRepository) Create(ctx context.Context, donor *entity.DonorMatch) error {
	return r.db.WithContext(ctx).Create(donor).Error
}

func (r *donorMatchRepository) GetByDonorID(
	ctx context.Context,
	donorID uuid.UUID,
) ([]entity.DonorMatch, error) {
	var donorMatches []entity.DonorMatch

	err := r.db.
		WithContext(ctx).
		Preload("BloodRequest").
		Where("donor_id IN (?)", donorID).
		// Match yang belum diundang requester tidak ditampilkan ke pendonor.
		Where("status <> ?", "matched").
		Order("created_at DESC").
		Find(&donorMatches).
		Error

	if err != nil {
		return nil, err
	}

	return donorMatches, nil
}

func (r *donorMatchRepository) CountAccepted(
	ctx context.Context,
	bloodRequestID uuid.UUID,
) (int64, error) {
	return countAccepted(r.db.WithContext(ctx), bloodRequestID)
}

func countAccepted(db *gorm.DB, bloodRequestID uuid.UUID) (int64, error) {
	var count int64

	err := db.
		Model(&entity.DonorMatch{}).
		Where(
			"blood_request_id = ? AND status = ?",
			bloodRequestID,
			"accepted",
		).
		Count(&count).
		Error

	return count, err
}

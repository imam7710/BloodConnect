package repository

import (
	"context"
	"errors"
	"time"

	"donor-service/app/internal/domain"
	"donor-service/app/internal/entity"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type donationRepository struct {
	db *gorm.DB
}

func NewDonationRepository(
	db *gorm.DB,
) domain.DonationRepository {
	return &donationRepository{
		db: db,
	}
}

func (r *donationRepository) Create(
	ctx context.Context,
	donation *entity.Donation,
) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// Two calls for the same match take turns on its blood request, so the
		// second one sees the donation made by the first.
		var bloodReq entity.BloodRequest
		if err := tx.
			Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("id = ?", donation.BloodRequestID).
			First(&bloodReq).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrBloodReqNotFound
			}
			return err
		}

		if bloodReq.Status == "cancelled" {
			return domain.ErrBloodReqCancelled
		}

		var existing int64
		if err := tx.
			Model(&entity.Donation{}).
			Where("donor_match_id = ?", donation.DonorMatchID).
			Count(&existing).Error; err != nil {
			return err
		}
		if existing > 0 {
			return domain.ErrDonationExists
		}

		return tx.Create(donation).Error
	})
}

func (r *donationRepository) FindOne(
	ctx context.Context,
	donationID uuid.UUID,
) (*entity.Donation, error) {
	var donation entity.Donation

	if err := r.db.
		WithContext(ctx).
		Where("id = ?", donationID).
		First(&donation).Error; err != nil {

		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrDonationNotFound
		}

		return nil, err
	}

	return &donation, nil
}

func (r *donationRepository) Complete(
	ctx context.Context,
	donationID uuid.UUID,
	requesterID uuid.UUID,
	donationDate time.Time,
) (*entity.Donation, error) {
	var donation entity.Donation

	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("id = ?", donationID).First(&donation).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrDonationNotFound
			}
			return err
		}

		// Locking the blood request makes concurrent completions for it take
		// turns, so each one counts the donations completed before it.
		var bloodReq entity.BloodRequest
		if err := tx.
			Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("id = ? AND requester_id = ?", donation.BloodRequestID, requesterID).
			First(&bloodReq).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrBloodReqNotFound
			}
			return err
		}

		if bloodReq.Status == "cancelled" {
			return domain.ErrBloodReqCancelled
		}

		result := tx.
			Model(&donation).
			Clauses(clause.Returning{}).
			Where("status = ?", "pending").
			Updates(map[string]any{
				"status":        "completed",
				"donation_date": donationDate,
				"confirmed_by":  requesterID,
			})
		if result.Error != nil {
			return result.Error
		}
		if result.RowsAffected == 0 {
			return domain.ErrInvalidDonationStatus
		}

		if bloodReq.Status == "completed" {
			return nil
		}

		// One match can have two donations: one made on accept and one made
		// through POST /donations. They count as one.
		var completed int64
		if err := tx.
			Model(&entity.Donation{}).
			Where("blood_request_id = ? AND status = ?", bloodReq.ID, "completed").
			Distinct("donor_match_id").
			Count(&completed).Error; err != nil {
			return err
		}

		if completed < int64(bloodReq.Quantity) {
			return nil
		}

		return tx.Model(&bloodReq).Update("status", "completed").Error
	})
	if err != nil {
		return nil, err
	}

	return &donation, nil
}

func (r *donationRepository) FindAllByRequesterID(
	ctx context.Context,
	requesterID uuid.UUID,
) ([]entity.Donation, error) {
	var donations []entity.Donation

	subQuery := r.db.
		WithContext(ctx).
		Model(&entity.BloodRequest{}).
		Select("id").
		Where("requester_id = ?", requesterID)

	err := r.db.
		WithContext(ctx).
		Where("blood_request_id IN (?)", subQuery).
		Order("created_at DESC").
		Find(&donations).
		Error

	if err != nil {
		return nil, err
	}

	return donations, nil
}

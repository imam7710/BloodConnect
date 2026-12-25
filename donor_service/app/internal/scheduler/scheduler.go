package scheduler

import (
	"context"
	"donor-service/app/internal/domain"
	"fmt"
	"log"
	"time"

	"github.com/go-co-op/gocron/v2"
)

const (
	matchInterval = time.Hour
	stopTimeout   = 10 * time.Second
)

type Scheduler struct {
	cron        gocron.Scheduler
	bloodReqUse domain.BloodRequestUsecase
}

func NewScheduler(bloodReqUse domain.BloodRequestUsecase) (*Scheduler, error) {
	return newScheduler(bloodReqUse, matchInterval)
}

func newScheduler(bloodReqUse domain.BloodRequestUsecase, interval time.Duration) (*Scheduler, error) {
	cron, err := gocron.NewScheduler(gocron.WithStopTimeout(stopTimeout))
	if err != nil {
		return nil, fmt.Errorf("create scheduler: %w", err)
	}

	s := &Scheduler{
		cron:        cron,
		bloodReqUse: bloodReqUse,
	}

	// A run that is still going when the next one is due makes that next run skip.
	if _, err := cron.NewJob(
		gocron.DurationJob(interval),
		gocron.NewTask(s.FindDonorMatch),
		gocron.WithSingletonMode(gocron.LimitModeReschedule),
	); err != nil {
		return nil, fmt.Errorf("schedule donor matching: %w", err)
	}

	return s, nil
}

func (s *Scheduler) Start() {
	s.cron.Start()
}

// Shutdown cancels the context of a running job and waits for the job to return.
func (s *Scheduler) Shutdown() error {
	return s.cron.Shutdown()
}

func (s *Scheduler) FindDonorMatch(ctx context.Context) {
	log.Println("[CRON] Finding Donor Match...")
	if err := s.bloodReqUse.ProcessDonorMatches(ctx); err != nil {
		log.Printf("[CRON] ERROR: Failed to process donor matches: %v\n", err)
	}
}

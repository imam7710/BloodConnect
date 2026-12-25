package scheduler

import (
	"context"
	"sync/atomic"
	"testing"
	"time"

	"donor-service/app/internal/domain"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// blockingUsecase keeps a run going until its context is cancelled.
type blockingUsecase struct {
	domain.BloodRequestUsecase
	started  chan struct{}
	runs     atomic.Int32
	finished atomic.Bool
}

func (u *blockingUsecase) ProcessDonorMatches(ctx context.Context) error {
	if u.runs.Add(1) == 1 {
		close(u.started)
	}
	<-ctx.Done()
	u.finished.Store(true)
	return ctx.Err()
}

func TestScheduler_SkipsOverlappingRunsAndStopsRunningJob(t *testing.T) {
	uc := &blockingUsecase{started: make(chan struct{})}

	s, err := newScheduler(uc, 20*time.Millisecond)
	require.NoError(t, err)
	s.Start()

	select {
	case <-uc.started:
	case <-time.After(2 * time.Second):
		t.Fatal("job did not start")
	}

	time.Sleep(200 * time.Millisecond)
	assert.Equal(t, int32(1), uc.runs.Load())

	require.NoError(t, s.Shutdown())
	assert.True(t, uc.finished.Load())
}

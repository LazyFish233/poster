package handlers

import (
	"sync"
	"time"
)

const aiRateLimitPerMinute = 5

var (
	aiRateMu sync.Mutex
	aiCalls  = map[uint][]time.Time{}
)

func allowAiGenerate(userID uint) bool {
	aiRateMu.Lock()
	defer aiRateMu.Unlock()

	now := time.Now()
	cutoff := now.Add(-time.Minute)
	prev := aiCalls[userID]
	filtered := prev[:0]
	for _, t := range prev {
		if t.After(cutoff) {
			filtered = append(filtered, t)
		}
	}
	if len(filtered) >= aiRateLimitPerMinute {
		aiCalls[userID] = filtered
		return false
	}
	filtered = append(filtered, now)
	aiCalls[userID] = filtered
	return true
}

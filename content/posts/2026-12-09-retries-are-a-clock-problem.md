---
title: Retries are a clock problem
description: Exponential backoff gets all the attention, but the interesting failures happen when every client shares the same idea of when to try again.
date: 2026-12-09
---

## The failure nobody plans for

Every service I have worked on has a retry policy. Almost none of them have a retry *strategy*, and the difference shows up on the worst possible day.

The typical shape is familiar: three attempts, backoff between them, give up. It works right up until the thing you are calling is slow rather than down. Then each request takes five seconds instead of fifty milliseconds, your worker pool is full of requests waiting on attempts that will all fail, and the downstream service — which was merely having a bad minute — now has a queue a mile long, because four hundred of your instances all decided to try again at the same moment.

The backoff curve is not the problem. The shared clock is.

## Why synchronised clients hurt

Suppose a dependency starts returning errors at 10:00:00. Every client that issued a request in the second before that will wait the same initial interval, then retry together. The dependency recovers, and one second later it is hit by the entire fleet at once, falls over again, and the cycle repeats. You have not built resilience. You have built a metronome.

The fix is not clever, it just has to be deliberate:

- **jitter** — add randomness to every delay, so clients spread out instead of aligning
- **a budget, not a count** — cap total time spent retrying, not the number of attempts
- **never retry what isn't safe** — a `POST` that creates a payment gets retried only with an idempotency key
- **shed load at the edge** — if you can't serve the retries, stop accepting new work

```go
func backoff(attempt int) time.Duration {
    base := time.Second << attempt          // 1s, 2s, 4s, 8s…
    if base > 30*time.Second {
        base = 30 * time.Second
    }
    return time.Duration(rand.Int63n(int64(base))) // full jitter
}
```

That single line of jitter does more for tail latency than any amount of tuning the base interval.

## A budget beats a count

Counts are misleading because attempts have wildly different costs. Three attempts against a service that fails instantly cost you nothing; three attempts against one that hangs for ten seconds cost you thirty, and your caller's own caller has probably given up long before then.

I have started expressing retries as a deadline shared with the original request:

```text
attempt 1  t+0ms     ┐
attempt 2  t+400ms   ├─ all inside the caller's 2s budget
attempt 3  t+1200ms  ┘
```

When the budget is gone, we stop — and we return a specific error, `err_retry_budget_exhausted`, rather than a generic timeout, because the person reading the dashboard at 3am needs to know which of the two it was.

## What I actually measure

The number that matters is not retry rate, it is **retry amplification**: how many extra requests your retries generate per original request. Under normal conditions it should sit near zero. The moment it climbs above, say, 0.5, something upstream is struggling and your retries are making it worse.

That is one metric, one graph, and it has caught more incidents for me than any other single line.

## The short version

Treat retries as a shared resource problem, not a per-request one. Add jitter, share a deadline, refuse to retry anything that isn't idempotent, and watch amplification. The rest is detail — and the detail is where the outages live.

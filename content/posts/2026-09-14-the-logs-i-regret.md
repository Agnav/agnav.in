---
title: The logs I regret
description: Six years of production logging has left me with a short list of things I will never put in a log line again.
date: 2026-09-14
---

## Logging is a user interface

The user of a log line is a tired engineer with a partial picture. Everything I write is for that person, and the test is whether it helps them answer one question: *what happened, and what should I do next?*

Most log lines fail that test, including plenty of mine.

## What I stopped doing

**Logging the exception and nothing else.** `error: something went wrong` with a stack trace tells you where, but never *why*. The useful information is the state: which id, which shard, what the payload looked like before we mangled it.

**Logging at a volume that hides the signal.** A worker that logs one line per item produces 40,000 lines a minute in normal operation, so when something actually breaks the evidence has already rolled out of the window. Summarise: log the batch, not every item.

**Logging secrets by accident.** This one is a rite of passage. Auth headers, tokens in URLs, a `user` object that contains an email address and a date of birth. Now there is a rule: anything that comes from a request goes through a redaction function before it reaches a logger, and the function is tested.

**Logging in prose.** `Started processing order` is a sentence a human wrote once. It cannot be aggregated, counted or grouped. Structured fields can:

```json
{"level":"warn","event":"payment.retry","order_id":"o_8123",
 "attempt":2,"reason":"upstream_503","next_in_ms":400}
```

One line, one event, a name that will still make sense in eighteen months when nobody remembers what `handleThing` did.

## The fields worth always having

If I could only keep four, they would be:

- `event` — a stable name for what happened, not a sentence
- an id that ties this line to the request, trace or row it belongs to
- `attempt` — almost every production bug I've chased involves something happening more than once
- `duration_ms` — the difference between "it failed" and "it failed after 30 seconds"

Everything else is context you can add when you learn you need it.

## Errors that explain themselves

The error a user sees and the error in the log should come from the same place. I have started treating error messages as part of the public interface of a service:

```text
payment provider rejected card (code: card_declined, provider: stripe, order: o_8123)
```

Not "internal error". The person reading it should be able to decide, without opening a debugger, whether to retry, refund, or wake up someone who knows.

## What I'd tell my past self

Log the state, not the story. Name events like they will be queried. Redact before writing. Keep the volume low enough that a real problem stands out. And when an incident is over, write down the log line you *wish* you had — that is the cheapest requirements document you will ever produce.

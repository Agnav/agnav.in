---
title: About me
description: Who I am, what I actually do all day, and how to reach me.
image: assets/images/ascii-art.webp
skills:
  - Backend development:
      - Node.js
      - Express.js
      - NestJS
      - TypeScript
      - JavaScript
      - Python
      - REST APIs
      - JWT
      - OAuth 2.0

  - Databases:
      - MongoDB
      - Mongoose
      - MongoDB Aggregation
      - MongoDB Atlas
      - PostgreSQL
      - DynamoDB
      - Redis
      - SQL
      - Indexing and Query Optimization

  - Queues and background jobs:
      - BullMQ
      - AWS SQS
      - AWS Lambda
      - Retries with Backoff
      - Idempotent Processing

  - Cloud and DevOps:
      - AWS S3
      - AWS Lambda
      - AWS ECS
      - AWS Amplify
      - AWS Cognito
      - Docker
      - GitHub Actions
      - Linux
      - CloudWatch
      - OpenTelemetry
      - Prometheus
      - Jaeger

  - Integrations:
      - Stripe
      - Razorpay
      - Meta Marketing API
      - Google Gemini API
      - Firebase Cloud Messaging

  - Frontend:
      - React
      - React Query
      - Zustand
---

## TL;DR

I'm Agnav. I build backend systems for a living: the APIs, workers and databases that sit behind a product and never get a screenshot. Most of my work is in Go and TypeScript, on Postgres, with a healthy suspicion of anything that calls itself a platform.

This site has no CMS in the usual sense. Every page here is a markdown file in the `content/` folder. When I want to publish something, I write the file, and the site renders it. That is the whole system.

## Work experience

:::experience
Diarchgo ↗ | Backend Engineer | June 2026 – October 2026 | /posts/postgres-is-a-queue-until-it-isnt | assets/images/diarchgo-logo.webp
Sipify ↗ | Software Engineer | September 2025 – May 2026 | /posts/migrations-that-dont-wake-anyone-up | assets/images/sipify.logo.webp
:::

## What a day looks like

Roughly, and in no particular order:

- reading a trace to find out why p99 latency doubled on Tuesday
- writing a migration that has to run while the site is serving traffic
- deleting a queue that two teams had quietly come to depend on
- explaining, again, that a cache is not a source of truth
- reviewing a pull request where the interesting part is the rollback plan

I like the parts of the job that are unglamorous. Correctness under concurrency, backfills, idempotency keys, the shape of an error message at 3am — these are the things that decide whether a product feels trustworthy.

## How I work

I write the design down before I write the code, usually as a short document with three sections: what the system must do, what it must never do, and what we will do when it does the wrong thing anyway. If a decision can't survive being written in a paragraph, it isn't a decision yet.

I prefer boring technology and explicit state. A job table you can query beats a workflow engine you can't. A column you can add beats a JSON blob you can't index. I change my mind when the evidence changes, and I keep the old reasoning around so we can tell which of us was wrong.

## Things I've spent real time on

| Area | What I did there |
| --- | --- |
| Payments | idempotent APIs, reconciliation, retry policy |
| Data pipelines | exactly-once *claims*, at-least-once reality |
| Postgres | partitioning, lock contention, vacuum archaeology |
| Reliability | on-call, blameless postmortems, SLOs that mean something |

## Things I'm still bad at

Saying no to an interesting technical problem when the dull one is what the team actually needs. I'm working on it, which is mostly a matter of writing down the cost before opening the editor.

## Now

Currently building backend infrastructure for a small team, reading about distributed systems history, and slowly writing a tool that turns messy logs into something a person can read. When I'm not at a keyboard I'm on a bicycle, which is the only place I reliably stop thinking about queues.

## Elsewhere

You can find me on [GitHub](https://github.com) and [LinkedIn](https://www.linkedin.com), or just [email me](mailto:hello@example.com). If something here was useful, wrong, or both, I'd like to hear about it.

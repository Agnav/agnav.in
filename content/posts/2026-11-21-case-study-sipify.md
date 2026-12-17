---
title: Sipify: Automating Meta Ads campaign creation
description: Building automated campaign workflows and streamlining ad creation for a live marketing automation platform.
date: 2026-11-21
image: 'assets/images/sipify-banner.webp'
skills:
      - NestJS
      - TypeScript
      - PostgreSQL
      - DynamoDB
      - AWS SQS
      - AWS Lambda
      - Stripe
      - Razorpay
      - Gemini API
      - Meta Marketing API
      - AWS Cognito
      - Docker
      - AWS ECS
      - GitHub Actions
---
## What is Sipify

Sipify is a live marketing automation platform. As a junior engineer I owned the backend for Meta campaign creation (campaigns, ad sets and targeting), and also worked on Stripe and Razorpay billing and a credit ledger.

## Asynchronous targeting generation

*SQS · Lambda · Dead-letter queue*

Targeting generation takes 45–60 seconds, so I moved it into a background job (SQS and Lambda) that starts when a user begins creating a campaign. It usually finishes before the user reaches the targeting page, and if it hasn’t, the page shows a loader. Failed jobs retry 3–4 times, with backoff on rate-limit errors and retries on 5xx errors, and other errors go to a dead-letter queue.

**Users don’t sit waiting on a slow lookup while they set up a campaign.**

## Validating Meta’s rules before submitting

*Campaign · Ad set · Ad*

Meta enforces rules its documentation doesn’t spell out, such as minimum budgets and options that require other options, so I built a validation layer that checks the campaign, ad set and ad together before a request is sent. I also used Gemini to suggest targeting keywords, then resolved them to Meta targeting IDs through Meta’s API.

**Invalid combinations are caught before they reach Meta.**

## Payments, credits and reconciliation

*Stripe · Razorpay · Credit ledger*

I built Stripe and Razorpay subscription webhooks that use the event ID as an idempotency key and record each event in a database transaction, so duplicate deliveries are ignored. I also built a credit top-up ledger that records each credit and debit with before and after balances and a transaction ID, and a job running every 60 seconds checks Razorpay for events missing from the database.

**Duplicate webhooks don’t double-credit an account, and missed events get caught.**

## Meta onboarding and deployment

*OAuth · Cognito · Docker · ECS*

I implemented Meta OAuth: exchanging the short-lived token for a long-lived one and re-authorizing when it expires after 60 days. Users manage around 15 ad accounts each. I also implemented JWT authentication backed by AWS Cognito, containerized the backend with Docker, built images in GitHub Actions, and migrated the marketing service from EC2 to AWS ECS.
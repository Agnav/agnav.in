---
title: Case study: Sipify 
description: Automating creative generation and Meta Ads campaign creation
date: 2026-10-30
---


## Sipify: Marketing made easier

Sipify is a live marketing automation platform. As a junior engineer I owned the backend for Meta campaign creation (campaigns, ad sets and targeting), and also worked on Stripe and Razorpay billing and a credit ledger.

01

SQS · Lambda · Dead-letter queue

## Asynchronous targeting generation

Targeting generation takes 45–60 seconds, so I moved it into a background job (SQS and Lambda) that starts when a user begins creating a campaign.

It usually finishes before the user reaches the targeting page. If it hasn’t, the page shows a loader.

Failed jobs retry 3–4 times, with backoff on rate-limit errors and retries on 5xx errors. Other errors go to a dead-letter queue.

### Business impact

Users don’t sit waiting on a slow lookup while they set up a campaign.

02

Campaign · Ad set · Ad

## Validating Meta’s rules before submitting

Meta enforces rules its documentation doesn’t spell out, such as minimum budgets and options that require other options.

Built a validation layer that checks the campaign, ad set and ad together before a request is sent.

Used Gemini to suggest targeting keywords, then resolved them to Meta targeting IDs through Meta’s API.

### Business impact

Invalid combinations are caught before they reach Meta.

03

Stripe · Razorpay · Credit ledger

## Payments, credits and reconciliation

Built Stripe and Razorpay subscription webhooks that use the event ID as an idempotency key and record each event in a database transaction, so duplicate deliveries are ignored.

Built a credit top-up ledger that records each credit and debit with before and after balances and a transaction ID.

A job running every 60 seconds checks Razorpay for events missing from the database.

### Business impact

Duplicate webhooks don’t double-credit an account, and missed events get caught.

04

OAuth · Cognito · Docker · ECS

## Meta onboarding and deployment

Implemented Meta OAuth: exchanging the short-lived token for a long-lived one and re-authorizing when it expires after 60 days. Users manage around 15 ad accounts each.

Implemented JWT authentication backed by AWS Cognito.

Containerized the backend with Docker, built images in GitHub Actions, and migrated the marketing service from EC2 to AWS ECS.

NestJS · TypeScript · PostgreSQL · DynamoDB · AWS SQS · AWS Lambda · Stripe · Razorpay · Gemini API · Meta Marketing API · AWS Cognito · Docker · AWS ECS · GitHub Actions
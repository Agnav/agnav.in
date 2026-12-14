---
title: Case study : DiarchGo
description: Working through refunds, notifications and admin tools for a live quick-commerce platform
date: 2026-11-21
image: 'assets/images/diarchgo-logo.webp'
skills:
  - NestJS
  - TypeScript
  - MongoDB 
  - Redis
  - BullMQ 
  - Razorpay 
  - Firebase Cloud Messaging (FCM) 
  - AWS S3 
  - AWS Amplify
---

## What is DiarchGo
 
DiarchGo is a live quick-commerce delivery service fulfilling daily orders through its own network of dark stores. I worked on the backend as part of a 3–4 person team, mainly on refunds, notifications and the admin dashboard. The apps below are what this backend powers.

| ***Platform app downloads*** | ***Android push success rate*** | ***iOS push accepted by APNs*** |
|:---:|:---:|:---:|
| **50K+** | **20% → 90%** | **0% → 80%** |
 
## Refund processing that can’t double-process
 
*MongoDB transactions · BullMQ · Idempotent job IDs*
 
- Ran refund creation and its related writes (status, refund record, inventory restock, assignments) in one MongoDB transaction.
 
- Moved refund execution onto BullMQ and Redis workers. A conditional status update (pending → processing) stops two workers picking up the same refund, and retries are bounded with backoff.
 
- Enqueued jobs only after the transaction commits, with idempotent job IDs, and checked eligibility against order balances and earlier refunds so concurrent requests can’t exceed the refundable amount.
 
**Reduced the risk of duplicate refunds and inconsistent order states.**
 
## Recovering stuck refunds and isolating notifications
 
*60-second sweep · 10-minute stale threshold*
 
- Added a scheduled sweep that finds refunds stuck in pending for over 10 minutes and re-enqueues them.
 
- Notification jobs are enqueued after the transaction commits, so a failed notification never affects the order or the refund.
 
**Interrupted refunds recover automatically instead of waiting for someone to fix them by hand.**
 
## Faster delivery recovery
 
*2 recovery APIs · 7 return-to-store reason categories*
 
- The old one-hour automatic cancellation cancelled orders whenever delivery ran late. I replaced the reliance on it with two admin APIs.
 
- Rider release frees a rider who is stuck on an active assignment. Return-to-store recovery lets an admin cancel an order so the rider returns the stock and the store confirms it.
 
- Return-to-store takes one of 7 reason categories plus optional notes, and each cancellation records which admin performed it.
 
**Admins can recover a stuck delivery without waiting for the one-hour cancellation.**
 
## Fixing push notifications
 
*Android: 20% → 90% · iOS: 0% → 80% (accepted by APNs)*
 
- Found the root cause: Android tokens weren’t refreshed after a user logged in again, and iOS devices had no FCM token registered.
 
- Added backend cleanup of tokens that FCM reports as invalid, and worked with the app team so the app registers a fresh token.
 
- Built queue-based dispatch for order, delivery and refund notifications, with exponential backoff and jitter, and no retries on permanent FCM errors.
 
**Android success rate rose by about 70 percentage points, and iOS went from no successful sends to 80%, per FCM reports.**
 
## Admin dashboard performance and exports
 
*3+ s → under 2 s · 30+ s export moved to the background*
 
- Found slow queries in MongoDB Atlas and added missing indexes, cutting analytics API response time from 3+ seconds to under 2 seconds (measured in Postman).
 
- Built customer segments (new, repeat, never-ordered) for the dashboard with a MongoDB aggregation.
 
- Moved a user-data CSV export that took 30+ seconds into a background job that uploads the file to S3 and emails the admins.
 
**Faster dashboards, and exports that no longer time out.**
 
 
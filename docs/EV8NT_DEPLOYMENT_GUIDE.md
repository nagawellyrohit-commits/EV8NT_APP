# EV8NT — AWS Deployment, Operations & Launch Readiness Guide

> **Primary Cloud Region:** AWS Asia Pacific (Mumbai) — `ap-south-1` (India-first commercial launch, low latency for Indian mobile/UPI/live scanning, DPDP Act data-residency alignment).
> **Launch Policy (§15):** Single complete integrated commercial launch after rigorous testing and internal operational rehearsals — **no mandatory external pilot**. Zero public deployment without explicit owner launch approval.

---

## 01. Environment Architecture

| Environment | Purpose | Infrastructure Footprint | External Integrations |
|---|---|---|---|
| **Local Dev** | Developer & automated test execution | Docker Compose (`PostgreSQL 16`, `Redis 7`, `MinIO S3`, `Mailpit`, `ClamAV`) | Sandbox/test adapters only |
| **Staging (`staging.ev8nt.com`)** | E2E verification, Meta/Google App Review, Razorpay test UPI, owner visual/operational rehearsals | AWS `ap-south-1` ECS Fargate (minimal HA), RDS PostgreSQL Single-AZ, ElastiCache, S3 Staging | Razorpay Test, Meta Sandbox WABA, MSG91 Test, Bedrock/Gemini Staging |
| **Production (`ev8nt.com`)** | Commercial launch | AWS `ap-south-1` Multi-AZ VPC (Public/Private/Isolated DB subnets), ALB + WAF, Auto-Scaling ECS Fargate (API, Workers, Next.js Web Marketplace, Next.js Provider Admin), RDS PostgreSQL 16 Multi-AZ + Read Replica, ElastiCache Multi-AZ, S3 + KMS + CloudFront | Live Razorpay UPI QR, Approved Meta Tech Provider WABA, Approved OAuth Email, TRAI DLT MSG91, Live AWS Rekognition/ClamAV, FCM/APNs |

---

## 02. Security, Secrets & Database Migration Hygiene

- **Zero Secrets in Git/Clients:** All credentials stored exclusively in **AWS Secrets Manager** and injected via ECS Task Execution IAM Roles.
- **Encryption:** TLS 1.3 everywhere in transit; AES-256 KMS encryption at rest for RDS, S3 (passports, KYC, tickets, invoices), Redis, and per-tenant OAuth tokens (`connected_channels`).
- **Database Migrations:** Forward-only versioned SQL migrations (`Prisma Migrate` / `TypeORM` migrations) executed via dedicated pre-deploy migration task with automatic RDS snapshot before every production release.
- **Provider Master Admin Bootstrap:** One-time idempotent secure CLI task bootstraps **Hiren Jhaveri** in `provider_admins` using verified mobile identity + OTP MFA; script disabled/locked post-bootstrap.

---

## 03. CI/CD Pipeline (GitHub Actions)

1. **PR Check:** Typecheck (`tsc --noEmit`) → Lint (`eslint`) → Unit Tests (`vitest`) → API Integration Tests (`Testcontainers`) → OpenAPI Schema Diff → Secret Scan (`gitleaks`) → Dependency Audit.
2. **Staging Deploy:** Build immutable Docker images → Push to AWS ECR → Run DB migrations → Deploy ECS Services → Run Playwright E2E smoke & 136-report sanity checks → Expo EAS Preview build (iOS TestFlight / Android Internal Testing).
3. **Production Release (Manual Owner Gate Required):** Explicit GitHub Environment approval → Pre-release RDS snapshot → Zero-downtime ECS blue/green rollout → Health/SLO verification → Expo EAS Production App Store / Play Store submission.

---

## 04. Backup, Disaster Recovery & Observability

- **Database Backups:** Automated daily RDS snapshots (35-day retention) + continuous WAL archiving (PITR with **RPO ≤ 5 minutes**).
- **Media Backups:** S3 Versioning + Object Lock on immutable GST invoices and closure archives + cross-region backup copy (`ap-south-2` Hyderabad) for DR (**RTO ≤ 60 minutes**).
- **Monitoring & Alerts:** CloudWatch + OpenTelemetry + PagerDuty/Email alerts for API 5xx > 0.5%, p95 latency > 500ms, UPI webhook failure, WhatsApp/Email queue dead-letter growth, offline scan sync backlog, and moderation service outage (which safely holds public media in quarantine).

---

## 05. Pre-Launch Production Readiness Checklist (Stage 08 Gate)

- [ ] All 123 journeys, 260 conditional branches, and 136 canonical reports verified passing in Stage 07.
- [ ] Figma File 03 visually validated and approved by Product Owner across all 16 pages.
- [ ] Figma File 04 technically validated and aligned with deployed AWS architecture.
- [ ] Professionally validated Legal Documents (Terms, AUP, Privacy Notice, Guest Terms + synopses + version-locked audio) published via Provider Console.
- [ ] CA-verified GST/SAC invoice configuration locked in `commercial_configs`.
- [ ] Live external approvals active: Razorpay UPI QR, Meta WhatsApp Tech Provider Embedded Signup, Google/Microsoft Email OAuth, India TRAI DLT SMS templates, Apple App Store & Google Play accounts.
- [ ] Independent security penetration test & cross-tenant isolation audit passed with zero Critical/High findings.
- [ ] Internal operational rehearsal completed (Marketplace enquiry → PS UPI payment → Event creation → Guest web registration → Offline multi-device live scan + gift → Wallet reconciliation → Event closure → Reports export).
- [ ] Explicit written **Owner Launch Approval** recorded in `EV8NT_DECISION_REGISTER.md`.

# Ops Runbook — 001-whatsapp-mvp-foundation

Status: draft
Created: 2025-10-27

## Purpose
Provide operational instructions, on-call escalation, and recovery steps to enforce the 24/7 delivery SLA and incident response.

## On-call & Escalation
- Primary on-call: operations-team (pager)
- Escalation: tech-lead -> ops-lead -> exec
- Contact info: TBD

## Incident Types & Playbooks
### Payment verification delay (>10 min)
- Trigger: alert `payment_verification_time_seconds_p95 > 600s`
- Immediate steps:
  1. Check `payment` reconciliation queue status (BullMQ)
  2. Check admin UI for pending evidence
  3. If manual verification backlog > X, assign staff and notify customers
  4. Log incident in incident tracker and notify stakeholders

### Delivery SLA breach (ETA deviation > 10 minutes)
- Trigger: `delivery_eta_deviation_seconds > 600s`
- Immediate steps:
  1. Check driver assignment module and delivery statuses
  2. If systemic (multiple deliveries), trigger backup dispatch or notify customers
  3. Apply compensation policy if applicable

## Runbook Maintenance
- Ownership: ops lead
- Review cadence: monthly
- Drill schedule: quarterly

## Compensation & Exception Policy
- If an order misses the 30-minute SLA due to operational error, apply voucher of ₦500 (example) and record the incident. Final policy to be approved by ops & product.

## Locations of key artifacts
- Metrics dashboards: monitoring system (Prometheus / Grafana)
- Logs: log collector (ELK/Papertrail)
- Security artifacts: `docs/security/`


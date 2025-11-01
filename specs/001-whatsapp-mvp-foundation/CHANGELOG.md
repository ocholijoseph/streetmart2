# CHANGELOG — 001-whatsapp-mvp-foundation

## 2025-10-27 (edits by automation)

- Aligned specification with project constitution:
  - Delivery SLA made a constitutional MUST: system MUST ensure delivery within 30 minutes of payment confirmation; added operational mitigation and notification requirements.
  - Uptime target updated to 99.9% for core ordering system.
- Added WhatsApp integration details (webhook payload, templates, rate limits, retry/backoff) and example templates in `contracts/templates/`.
- Added Payment & Security requirements: field-level encryption, audit trails, duplicate payment handling, manual verification workflow.
- Added Inventory & Reservation entity and reservation semantics in `data-model.md`.
- Added Zones & ETA calculation guidance in `spec.md` and follow-up action items in `research.md`.
- Added monitoring metrics and alert thresholds to `plan.md`.
- Added inventory/reservation related tasks (T056-T058) and compliance / ops tasks (T059-T062) to `tasks.md`.
- Annotated admin dashboard and data-export tasks with spec references.
- Updated checklists to reference the new spec sections for WhatsApp, order, and delivery.

## Rationale
These edits address constitution alignment issues (delivery SLA, uptime) and fill gaps identified by the analysis: payment security, inventory reservation semantics, monitoring/alerts, and compliance tasks.

## Next steps
- Run analysis to confirm no CRITICAL issues remain and ensure checklists map to spec sections.
- Produce ops runbook and PCI gap analysis (T059, T062).

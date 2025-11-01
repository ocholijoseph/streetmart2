# PCI DSS Gap Analysis — Street Mart WhatsApp MVP

Status: draft
Created: 2025-10-27

## Purpose
This document captures the current PCI-relevant scope for the MVP (bank-transfer payments) and lists gaps, remediation actions, owners, and target dates required to reach PCI DSS readiness should card payments be introduced or if internal policy requires PCI-equivalent controls for reconciliation.

## Scope
- Payment flows: bank transfer reconciliation only (no card data stored)
- Systems in scope: payment database tables, reconciliation UI, audit logs, encryption services, admin endpoints that access payment evidence
- Exclusions: third-party bank infrastructure, WhatsApp provider

## Current Controls
(Enumerate implemented controls)
- Field-level encryption for payment.reference_code (planned / TODO)
- Audit trail for payment state transitions (planned / TODO)
- KMS-based key management (planned / TODO)

## Gap Table
| ID | Requirement Area | Current State | Gap | Remediation | Owner | Target Date |
|----|------------------|---------------|-----|-------------|-------|-------------|
| G1 | Encryption at rest | Partial | Payment fields not yet fully encrypted | Implement field-level encryption (T031a) and key rotation | eng | yyyy-mm-dd |
| G2 | Audit logging | Partial | Audit trail schema defined but not populated | Implement audit logging (T031c) and immutable storage | eng | yyyy-mm-dd |
| G3 | External audit | None | No external penetration test / audit scheduled | Schedule pen-test (T060) and remediation window | sec | yyyy-mm-dd |

## Recommended Next Steps
1. Complete T031a–T031c (encryption, middleware, audit service).
2. Execute T059 (PCI gap analysis) — this document is the initial artifact.
3. Schedule T060 (external pen-test) and remediate findings.
4. Produce compliance documentation (T061) and obtain approvals.

## Notes
- Bank-transfer-only MVP reduces PCI scope; nevertheless, we must maintain encryption and audit controls per constitution.
- This document is a living artifact; update as tasks complete.

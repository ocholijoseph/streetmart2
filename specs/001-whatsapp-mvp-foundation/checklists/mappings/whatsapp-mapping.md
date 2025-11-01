# WhatsApp Checklist Mapping

This file maps `checklists/whatsapp.md` items to `spec.md` sections for traceability and review.

- CHK001 -> Spec §WA-1 (Webhook payload fields)
- CHK002 -> Spec §WA-1 (Message body format)
- CHK003 -> Spec §WA-2 (Template definitions)
- CHK004 -> Spec §WA-2 (Supported commands list)
- CHK005 -> Spec §WA-4 (Handling malformed messages / retries)
- CHK006 -> Spec §WA-2 (Natural language processing scope)
- CHK007 -> Spec §WA-2 (Browsing/navigation templates)
- CHK008 -> Spec §WA-1 / §WA-2 (Search result presentation)
- CHK009 -> Spec §WA-2 (Payment instruction format)
- CHK010 -> Spec §WA-2 (Status notification templates)
- CHK011 -> Spec §WA-2 (Message format consistency)
- CHK012 -> Spec §FR-001 / Spec §WA-2 (Product display alignment)
- CHK013 -> Spec §FR-002 / Spec §WA-2 (Support patterns)
- CHK014 -> Spec §WA-2 / Spec §NFR (NLP measurability) [requires test definition]
- CHK015 -> Spec §WA-3 / plan.md (Response time requirements)
- CHK016 -> Spec §WA-1 (Search relevance definitions)
- CHK017 -> Spec §WA-3 (Concurrent handling)
- CHK018 -> Spec §WA-3 (Rate limits)
- CHK019 -> Spec §WA-4 (Delivery failure scenarios)
- CHK020 -> Spec §WA-5 (Session lifecycle)
- CHK021 -> Spec §WA-4 (Network issues)
- CHK022 -> Spec §WA-4 (Queue overflow handling)
- CHK023 -> Spec §WA-4 (Service outages)
- CHK024 -> Spec §WA-3 (Spam/flood protection)
- CHK025 -> plan.md (Message latency targets)
- CHK026 -> plan.md (Concurrent capacity)
- CHK027 -> Spec §WA-3 (Quota management)
- CHK028 -> Spec §WA-1 (Version dependency)
- CHK029 -> Spec §WA-1 (Message size assumptions)
- CHK030 -> Spec §WA-5 (Business verification)

# Notes
- Items marked as requiring tests should be exercised by `tests/contract/` scenarios. After spec updates/tests, mark corresponding checklist items complete.

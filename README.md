# Street Mart — WhatsApp MVP (developer quickstart)

This is a minimal project skeleton for the Street Mart WhatsApp MVP backend.

Quick start (local):

1. Install dependencies:

```bash
npm install
```

2. Run in development mode:

```bash
npm run dev
```

3. Health check:

```bash
curl http://localhost:3000/health
```

Notes:
- The server provides a stub `/whatsapp/webhook` endpoint matching the contracts/openapi.yaml; implement handlers and queuing per spec.
- Use `contracts/templates/` for message templates in dev mode.

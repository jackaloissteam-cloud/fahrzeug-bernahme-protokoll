# PRD — Rücknahme-Protokoll (Autolog-Pro-2 Port)

## Original Problem Statement
> "Autolog-Pro-2 Nicht bearbeitbar" — User had a Caffeine.ai / Internet Computer (Motoko) vehicle handover protocol app (Fahrzeug-Übernahmeprotokoll) that they could not edit in Emergent. Source repo: https://github.com/jackaloissteam-cloud/fahrzeug-bernahme-protokoll.git

## User Choices (verbatim)
- "Was wäre die optimale Lösung zur lokalen, iPhone Nutzung mit Bilder Upload ohne Login für mehrere Kollegen"
- "PDF ja Bilder Max 20"

→ Decision: Progressive Web App (React + FastAPI + MongoDB), iPhone-optimized, max 20 photos/protocol, PDF export, NO LOGIN, name-only identification.

## Architecture
- **Backend:** FastAPI (Python 3.11) on port 8001, all routes prefixed `/api`
- **Database:** MongoDB (collection `protocols`)
- **Storage:** Local disk `/app/backend/uploads/{protocol_id}/{filename}.jpg`
- **PDF:** ReportLab (server-side, with embedded photos + signatures)
- **Frontend:** React 19 + Tailwind + Shadcn/Lucide + Sonner toasts, served on port 3000
- **PWA:** manifest.json + iOS Safari meta tags, installable to iPhone home screen

## Core Features (Implemented)
- ✅ Name-prompt at first launch (stored in localStorage `ersteller-name`); no auth
- ✅ Protocol list with search (Kennzeichen, Leasingnehmer, Modell, Ersteller)
- ✅ Multi-section accordion form (9 sections, ~70 fields)
- ✅ Form auto-saves draft to localStorage while editing new protocols
- ✅ Kennzeichen/VIN auto-uppercase
- ✅ Ja/Nein toggle buttons, B/V/R checkboxes for Innenraum, Tankfüllung pill group
- ✅ Touch-friendly signature pad (2 signatures: Abholer + Bevollmächtigter)
- ✅ Photo upload (camera capture on iPhone), max 20, server-side resize to 1600px JPEG
- ✅ PDF export with all fields, signatures, and photos
- ✅ Edit, update, delete protocols
- ✅ PWA manifest + iOS meta tags + custom icons (192/512)
- ✅ Mobile-first responsive (390×844 verified, sticky header + bottom action bar)
- ✅ All interactive elements have `data-testid` attributes

## API Endpoints
- `GET /api/` — health
- `GET /api/protocols` — list (summary)
- `POST /api/protocols` — create
- `GET /api/protocols/{id}` — fetch full
- `PUT /api/protocols/{id}` — update (send full payload)
- `DELETE /api/protocols/{id}` — delete (+ cleanup photos)
- `POST /api/protocols/{id}/photos` — upload (multipart, max 20)
- `GET /api/protocols/{id}/photos/{fname}` — serve image
- `DELETE /api/protocols/{id}/photos/{fname}` — remove image
- `GET /api/protocols/{id}/pdf` — generate PDF

## Implementation Timeline
**Jan 2026 — Initial build:**
- 2026-01: Ported ICP/Motoko backend to FastAPI + MongoDB; rebuilt React frontend with PWA support.
- Backend tested via /app/backend/tests/test_protocols.py — 100% pass (19 cases).
- Frontend tested twice on iPhone viewport — 2 bugs fixed (nested-button hydration + Sonner overlap).

## Known Notes / Limitations
- ⚠️ Photos stored on local container disk (`/app/backend/uploads/`). Kubernetes restarts wipe photos. For long-term durability, migrate to object storage (S3/GCS) later.
- PUT replaces all fields (no PATCH) — frontend always sends full Protocol object on save.

## Backlog / Future Enhancements (P1/P2)
- **P1:** SVG damage marker overlay on car diagram (the original Caffeine app had this — currently stored as `damage_markers: []` in the model but UI not yet wired)
- **P1:** Service Worker for true offline support (queue uploads when offline)
- **P2:** Cloud storage (S3) for photos instead of local disk
- **P2:** Multi-tenant team scoping (currently all colleagues share the same protocol list — intentional per requirement)
- **P2:** Bulk export (ZIP of all PDFs)
- **P2:** Email PDF directly from app
- **P2:** Optical text recognition on tacho photos to pre-fill km

## Test Credentials
None — app is auth-less by design.

## Files
- `/app/backend/server.py` — main FastAPI app
- `/app/backend/pdf_generator.py` — ReportLab PDF builder
- `/app/frontend/src/App.js` — view router
- `/app/frontend/src/components/UserPrompt.jsx` — first-launch name screen
- `/app/frontend/src/components/ProtocolList.jsx` — list + search + delete
- `/app/frontend/src/components/ProtocolForm.jsx` — main form (9 sections)
- `/app/frontend/src/components/FormPrimitives.jsx` — TextInput / CheckboxRow / JaNein / Section / BVRRow
- `/app/frontend/src/components/SignaturePad.jsx` — canvas signature
- `/app/frontend/src/api.js` — axios client
- `/app/frontend/src/protocol.js` — default model + constants
- `/app/frontend/public/manifest.json` — PWA manifest

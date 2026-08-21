# Sign2Voice

**"Let Every Sign Be Heard."**

Sign2Voice is an AI-powered Indian Sign Language (ISL) → Text → Speech
accessibility prototype. It helps bridge communication between people who
use ISL and people who don't understand it, and adds an optional,
privacy-conscious blockchain layer to make a communication *record*
tamper-evident.

Submitted under **Blockchain & AI Innovation — Track 2: Blockchain for
Social Impact**.

> **This is a hackathon MVP, not a complete ISL translator.** It supports
> a limited vocabulary of ~12 signs to prove the full pipeline works
> end-to-end. It does not claim full ISL coverage or 100% accuracy. See
> [Limitations](#limitations--honest-project-status) below.

---

## Table of contents

- [What it does](#what-it-does)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Setup & running locally](#setup--running-locally)
- [Environment variables](#environment-variables)
- [Recognizing real signs (training data)](#recognizing-real-signs-training-data)
- [Blockchain verification](#blockchain-verification)
- [Deployment](#deployment)
- [Demo flow (2–3 min)](#demo-flow-2–3-min)
- [Limitations & honest project status](#limitations--honest-project-status)
- [Future scope](#future-scope)
- [Social impact](#social-impact)

---

## What it does

```
USER SIGNS
   ↓
CAMERA
   ↓
HAND LANDMARK DETECTION (MediaPipe)
   ↓
ISL SIGN RECOGNITION (on-device k-NN classifier)
   ↓
SIGN SEQUENCE
   ↓
NATURAL SENTENCE (deterministic templates)
   ↓
TEXT + SPEECH (browser SpeechSynthesis)
   ↓
OPTIONAL: privacy-conscious blockchain verification of the session record
```

Everything through **text + speech is fully built and runs today**, entirely
on-device — no camera frame ever leaves the browser. The **blockchain
verification step is designed and the frontend/UI for it is complete**, but
the backend + smart contract it talks to are not yet deployed — see
[Blockchain verification](#blockchain-verification).

## Architecture

```mermaid
flowchart TD
    subgraph Browser["Frontend — React + TypeScript + Vite"]
        Cam["Camera (getUserMedia)"]
        MP["MediaPipe Hand Landmarker"]
        Feat["Feature extraction"]
        Clf["k-NN Sign Classifier\n(on-device, trained from\nsrc/data/signSamples.json)"]
        Seq["Sign sequence"]
        Sent["Sentence engine\n(deterministic templates)"]
        TTS["Browser SpeechSynthesis"]
        Hist["Session history\n(localStorage)"]
    end

    subgraph Backend["Backend — Node.js + Express + TypeScript"]
        API["/api/translate\n/api/health"]
        Verify["/api/verification/*\n(designed, not yet implemented\n— see Limitations)"]
    end

    subgraph Chain["Blockchain testnet (planned)"]
        SC["Smart contract\nrecordHash() / verifyRecord()"]
    end

    Cam --> MP --> Feat --> Clf --> Seq --> Sent --> TTS
    Seq -.->|optional, HTTP| API
    Sent -->|"Create Verification"\nbutton| Verify
    Verify -.->|planned| SC
    Seq --> Hist
    Verify -.->|planned, hash + tx result| Hist
```

Key design decisions:

- **Recognition never leaves the device.** No camera frame, video, or
  biometric data is ever uploaded anywhere.
- **The LLM/AI never decides *which sign* was made.** Recognition comes
  exclusively from the on-device CV pipeline. An optional sentence
  *correction* step (`src/lib/sentence/llmCorrection.ts`) is stubbed but
  unused, and would only ever smooth phrasing of a sentence it's given.
- **Blockchain never stores conversation content.** Only a hash of a
  non-sensitive session record (recognized phrase + sentence + timestamp)
  is ever intended to be written on-chain — see
  [Blockchain verification](#blockchain-verification).

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 |
| Computer vision | `@mediapipe/tasks-vision` (hand landmarks) + custom k-NN classifier |
| Sentence generation | Deterministic template engine (`src/lib/sentence`) |
| Speech | Browser Web Speech API (`SpeechSynthesis`) |
| Backend | Node.js, Express, TypeScript, Zod validation |
| Blockchain (planned) | Solidity + ethers.js on a public testnet — not yet implemented |
| Routing | React Router v7 |

## Project structure

```
Sign2Voice-FINAL-/
├── src/
│   ├── components/        # UI components, grouped by feature (home, translate, verify, ui, layout)
│   ├── pages/              # Home, Translate, History, Verify, NotFound
│   ├── hooks/               # useCamera, useSignRecognizer, useTextToSpeech
│   ├── lib/
│   │   ├── vision/          # MediaPipe wiring, feature extraction, classifier, enrollment
│   │   ├── sentence/         # buildSentence templates + LLM-correction stub
│   │   ├── recognizer/        # SignRecognizer interface (mock + real implement it identically)
│   │   └── history/            # localStorage session history
│   ├── services/api/            # Typed fetch wrapper + endpoints (translate, verification)
│   ├── data/                      # vocabulary.ts (supported signs), signSamples.json (trained data)
│   └── dev/VisionLab.tsx           # Internal tool to record training samples (not linked in nav)
└── backend/
    └── src/
        ├── routes/ controllers/ services/     # /api/health, /api/translate
        └── middleware/                          # validation, CORS, centralized error handling
```

## Setup & running locally

**Frontend:**

```bash
npm install
cp .env.example .env      # adjust VITE_API_URL if needed
npm run dev                # http://localhost:5173
```

**Backend** (only needed for `/api/translate`; the app works without it —
sentences are also built locally for instant feedback):

```bash
cd backend
npm install
cp .env.example .env
npm run dev                 # http://localhost:4000
```

**Production build:**

```bash
npm run build                # tsc -b && vite build → dist/
npm run preview               # serve the production build locally
```

**Type-check / lint:**

```bash
npm run lint                    # oxlint
```

## Environment variables

**Frontend (`.env`, see `.env.example`):**

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Base URL of the backend API, including `/api`. Defaults to `http://localhost:4000/api`. |

**Backend (`backend/.env`, see `backend/.env.example`):**

| Variable | Purpose |
|---|---|
| `PORT` | Port the Express server listens on (default `4000`). |
| `CORS_ORIGIN` | Comma-separated allowed frontend origin(s). |
| `NODE_ENV` | `development` / `production`. |

No secrets are ever exposed to the frontend bundle — the backend is the
only thing that would hold API keys or private keys, and none exist yet
because the blockchain service isn't built (see below).

> ⚠️ **Housekeeping:** an earlier `.env.local` in this project had a live
> Vercel OIDC token committed to it. `.gitignore` already excludes
> `.env*` going forward, but rotate that token in the Vercel dashboard
> before the demo just to be safe, and never commit `.env.local`.

## Recognizing real signs (training data)

The classifier ships with **zero trained samples** by design — Sign2Voice
never fabricates reference gestures. To make recognition actually detect
signs:

1. Run the app and open `/dev/vision` (an internal tool, intentionally not
   linked from the nav).
2. Record a few samples per supported sign (see `src/data/vocabulary.ts`
   for the list).
3. Export and save the result as `src/data/signSamples.json`.
4. Reload — `/translate` will now report a non-zero sample count and start
   recognizing.

## Blockchain verification

**Current status: designed and wired on the frontend, not yet implemented
on the backend.**

What exists today:
- A complete UI flow — "Create Verification" button, a loading state, a
  success panel (network / record hash / transaction hash), and a graceful
  error state if the call fails (`src/components/translate/VerificationPanel.tsx`).
- A typed API client expecting `POST /api/verification/create` and
  `GET /api/verification/:sessionId` (`src/services/api/verification.ts`).
- Local session history that records `pending` → `verified`/`failed`
  status per session (`src/lib/history/sessionHistory.ts`), so `/history`
  and `/verify` are fully functional against whatever the backend returns.

What's intentionally **not** built yet:
- The Express `/api/verification/*` routes.
- The Solidity smart contract (`recordHash(bytes32)` / `verifyRecord(bytes32)`)
  and its testnet deployment.
- The `ethers.js` wiring that would connect the two.

Because none of that exists, pressing "Create Verification" today
surfaces the app's real, non-technical error state rather than ever
faking a transaction hash — this is intentional per the project's rule to
never fabricate blockchain transactions. Building this out is the single
highest-value follow-up phase (see [Future scope](#future-scope)).

## Deployment

The frontend deploys as a static Vite build (this project already has a
`.vercel` project link). Standard flow:

```bash
npm run build
vercel deploy --prod        # or use the Vercel dashboard / git integration
```

Set `VITE_API_URL` in the Vercel project's environment variables to point
at wherever the backend is hosted. The backend (`/backend`) is a plain
Express app and can deploy to any Node host (Render, Railway, Fly.io,
etc.) — set `CORS_ORIGIN` there to the deployed frontend's URL.

## Demo flow (2–3 min)

1. Open Sign2Voice — land on the hero, scroll through *How it works*.
2. Go to **/translate**, start the camera (call out: "nothing is recorded
   or uploaded").
3. Perform 2–3 supported signs (e.g. `HELLO`, `THANK YOU`) — show the
   confidence indicator and sign sequence building live.
4. Show the generated sentence, hit **Speak** — it's read aloud.
5. Hit **Clear**, show the empty state.
6. Go to **/verify**, explain the *intended* flow: a hash of the session
   record — never the conversation content — would be written to a
   testnet, then re-checked live on lookup for tamper-evidence.
7. Be upfront in the pitch: *"the verification UI, history, and API
   contract are fully built — the smart contract and backend endpoint are
   the next milestone."* This is a stronger, more credible story than
   claiming a fake transaction.
8. Close on the pitch line below.

**Pitch line:**

> "Sign2Voice uses AI to bridge communication barriers between ISL users
> and non-signers, while blockchain provides a privacy-conscious,
> tamper-evident verification layer for communication/service records."

## Limitations & honest project status

- Supports ~12 ISL signs — a proof-of-concept vocabulary, not full ISL.
- No accuracy guarantee is made or should be claimed live.
- Recognition quality depends entirely on how many/good the samples
  recorded via `/dev/vision` are — it ships with none.
- **Blockchain verification (Phase 8/9 of the build plan) has no backend
  or smart contract yet** — see [above](#blockchain-verification). The
  app already handles this failure gracefully rather than faking success.
- `/api/translate` exists on the backend but isn't on the hot path — the
  UI builds sentences locally for instant offline feedback.
- Session history lives in `localStorage`, per-browser — it isn't synced
  across devices or backed by a database.

## Future scope

- Implement the Solidity contract and deploy to a public testnet; wire
  `POST /api/verification/create` and `GET /api/verification/:sessionId`
  with real `ethers.js` calls.
- Grow the trained vocabulary past the current ~12 signs.
- Server-side or shared classifier training so recognition quality doesn't
  depend on one person's local recordings.
- Multi-user / account-backed history instead of per-browser `localStorage`.
- Two-way translation (text/speech → ISL avatar or video).

## Social impact

Communication access is a persistent barrier between ISL users and people
who don't sign. Sign2Voice demonstrates a low-cost, privacy-respecting
path to closing part of that gap: recognition runs entirely on-device (no
camera data ever leaves the browser), and the optional blockchain layer is
designed to prove a communication record wasn't tampered with — useful in
contexts like service-desk assistance requests — without ever putting the
conversation itself on a public ledger. It's an intentionally small proof
of concept built to show the full path from *gesture* to *verified,
spoken sentence* is real and extensible, not a finished product.

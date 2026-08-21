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

The live camera pipeline runs entirely on-device — no camera frame leaves the
browser. The repository also includes an explicit **Demo mode** on
`/translate` so the complete text, speech, and verification workflow can be
shown before real enrollment samples are available. Demo output is clearly
separated from live recognition.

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
      Verify["/api/verification/*\n(hash + ethers transaction)"]
    end

   subgraph Chain["Blockchain testnet"]
        SC["Smart contract\nrecordHash() / verifyRecord()"]
    end

    Cam --> MP --> Feat --> Clf --> Seq --> Sent --> TTS
    Seq -.->|optional, HTTP| API
    Sent -->|"Create Verification"\nbutton| Verify
   Verify --> SC
    Seq --> Hist
   Verify -->|hash + tx result| Hist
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
| Blockchain | Solidity RecordRegistry + ethers.js backend service; deployable to a public testnet |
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

**Contracts** (needed for live verification transactions):

```bash
cd contracts
npm install
copy .env.example .env    # fill in Sepolia RPC and a testnet-only key
npm test                  # local Hardhat tests
npm run deploy:sepolia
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

**Contracts (`contracts/.env`):**

| Variable | Purpose |
|---|---|
| `SEPOLIA_RPC_URL` | JSON-RPC endpoint for the deployment network. |
| `DEPLOYER_PRIVATE_KEY` | Testnet-only deployer key; never commit it. |

After deployment, set `BLOCKCHAIN_RPC_URL`, `BLOCKCHAIN_PRIVATE_KEY`,
`BLOCKCHAIN_CONTRACT_ADDRESS`, and `BLOCKCHAIN_NETWORK` in `backend/.env`.

No secrets are exposed to the frontend bundle. The backend holds the
transaction key, while the contracts workspace holds only the deployment key.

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

Until samples are enrolled, choose **Use demo mode** on `/translate` and run
the labeled `I / NEED / WATER` sequence. This is a scripted product demo, not
live AI recognition.

## Blockchain verification

**Current status: implemented in the repository; deployment is environment
dependent.**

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
- A persistent database for verification metadata. The MVP keeps this map in
   backend memory, so restarting the backend loses lookup metadata.

If blockchain environment variables are missing, pressing "Create
Verification" shows a user-safe configuration error and preserves the
translation. Once the contract is deployed and backend variables are set,
the endpoint submits a real transaction and the verification page reads live
contract state.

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
3. If trained samples are available, perform supported signs and show the
   confidence indicator and sequence building live. Otherwise choose **Use
   demo mode** and run the labeled `I / NEED / WATER` sequence.
4. Show the generated sentence, hit **Speak** — it's read aloud.
5. Hit **Create Verification** after configuring the backend and deployed
   contract. Show the returned hash and transaction.
6. Go to **/verify** and re-check the same session against live chain state.
7. Close on the pitch line below.

**Pitch line:**

> "Sign2Voice uses AI to bridge communication barriers between ISL users
> and non-signers, while blockchain provides a privacy-conscious,
> tamper-evident verification layer for communication/service records."

## Limitations & honest project status

- Supports ~12 ISL signs — a proof-of-concept vocabulary, not full ISL.
- No accuracy guarantee is made or should be claimed live.
- Recognition quality depends entirely on how many/good the samples
  recorded via `/dev/vision` are — it ships with none.
- Blockchain verification requires a deployed contract and configured backend;
   missing configuration is handled gracefully rather than faking success.
- `/api/translate` exists on the backend but isn't on the hot path — the
  UI builds sentences locally for instant offline feedback.
- Session history lives in `localStorage`, per-browser — it isn't synced
  across devices or backed by a database.

## Future scope

- Persist verification metadata in a small production database instead of
   the current in-memory MVP map.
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

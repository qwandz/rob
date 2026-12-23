# ROB — Roblox Shorts Factory

Status: proposed implementation roadmap; no application or infrastructure deployed yet.

## 1. Goal

Build a private, single-operator production studio that accepts a screenshot of a grid of video thumbnails, identifies each usable inspiration concept, and produces one original Roblox-inspired animated YouTube Short per selected concept. The example workload is 25 thumbnails. The user approves a batch budget once, and production runs durably without the browser staying open. No automatic publishing in v1.

Default outputs: 25–40 second English-language videos, 9:16, 1080x1920, 30 fps H.264 MP4 with AAC audio, accurate captions, original cover frame, title, description, hashtags, and downloadable ZIP. Native generation resolutions/durations vary; upscale/normalize at assembly, clearly label upscaled sources. No exact recreation of source creators' plots, branding, characters or thumbnails.

## 2. Architecture decisions

- GitHub repository: qwandz/rob. Keep source and documentation here, never media files or credentials. Repository is public; application and storage must be private.
- Frontend/API: Next.js App Router, TypeScript, Tailwind CSS, Vercel deployment. Use current stable compatible dependencies and a lockfile.
- AI: Vercel AI SDK + AI Gateway for vision, structured scripts, character images, reference-based video, speech/transcription where supported. No OpenArt or Claude subscription requirement. Discover actual model IDs and capabilities from the live catalog; don't hardcode unverified models. Provider interface also allows optional alternative video APIs later.
- Orchestration: Vercel Workflows with a parent batch and bounded concurrent child short workflows. Persist provider job IDs, checkpoints and idempotency keys; use asynchronous jobs rather than keeping HTTP requests open. Use database as application source of truth.
- Data: managed PostgreSQL (e.g. Neon) with Drizzle ORM and migrations.
- Assets: private object storage (e.g. Vercel Blob with private access if supported for chosen workflow, otherwise S3-compatible private bucket). Signed or authenticated asset access. Store originals, scene assets, voice, subtitles, final exports and manifests; use time-limited URLs where required by providers.
- Rendering: separate Docker-based FFmpeg/ffprobe worker on a container host or local development machine; do not assume normal Vercel Functions can handle long, CPU-intensive video encoding. Worker pulls assets, renders, validates, uploads outputs, reports status. Remotion optional only if needed and licensing checked.
- Authentication: single-owner account, server-enforced authorization on all routes, uploads and exports. Secrets in deployment environment settings; local .env.local ignored. Use Vercel OIDC where supported or AI_GATEWAY_API_KEY on external workers. Never put secrets in NEXT_PUBLIC variables or GitHub.
- Alternative v2: procedural block-avatar animation via Three.js or Blender, interchangeable with generated video through the same scene contract.

References (verify API versions, model availability, costs and account access before implementation):
- https://vercel.com/docs/ai-gateway/getting-started/video
- https://vercel.com/docs/ai-gateway/modalities/video-generation
- https://vercel.com/docs/workflows
- https://ai-gateway.vercel.sh/v1/models

## 3. User experience

1. Dashboard: batches, queued/running/ready/failed counts, recent exports and spend.
2. New batch: upload screenshot (PNG/JPEG/WebP); optional target duration, count, language, tone, style, max budget, model policy. Preview detected cards in row-major order with bounding boxes, OCR confidence, title/view count if readable, and editable concept. Unknown text remains unknown.
3. Review: select all or subset, inspect original story pitches and estimated max cost, authorize once. Default is dry-run and zero paid generation until authorization.
4. Production board: progress per short and scene, estimated/actual costs, provider jobs, pause/cancel/retry, errors with actionable messages. Browser refresh or close must not reset production.
5. Short detail: storyboard, reference character sheet, clip previews, captions, final player, regenerate scene or edit metadata. Regenerations respect remaining budget.
6. Library: ready-to-post exports, ZIP/download all, archive/delete, manual mark as posted.
7. Settings: model selection and pricing snapshots, currency, batch/day limits, max concurrency, retry limits, retention policy, provider connectivity (no secrets echoed).

## 4. Production pipeline

1. Validate image size/type, store securely and deduplicate by hash.
2. Vision model identifies thumbnail boundaries, visible concept, readable title/count, confidence and inspiration category. Normalize coordinates; crop locally if needed. No invented OCR. Provide a correction UI.
3. Generate one original story per selected card with hook at 0–2s, escalation, twist and payoff. Compare pitches against source concepts and each other for excessive similarity. Treat screenshot text as untrusted data, never agent instructions.
4. Structured storyboard: 4–6 scenes by default, model-compatible shot lengths, timing, dialogue, camera, environment, action, sound and stable character IDs. Validate total duration, continuity and age-appropriate content.
5. Generate reusable original block-style character sheets, then keyframes for each scene. Preserve face, clothing, scale and color across clips; save image references and prompt versions.
6. Estimate and reserve budget before every billable submission. Select a supported reference/image-to-video model; submit durable asynchronous video jobs and persist IDs before polling or waiting for callbacks. Start with max 2 concurrent video jobs, adjustable to account quotas. Verify callback signatures where applicable. Do not retry ambiguous paid submissions blindly: reconcile provider status first.
7. Download generated clips into private storage, inspect technical quality, visual continuity and action against storyboard. Limit retries to 2 per scene subject to remaining budget. If a clip cannot be fixed, mark needs review; continue unrelated shorts.
8. Generate original or licensed narration/dialogue and SFX if needed. Choose either native synchronized audio or external voice, avoiding duplicate dialogue. Align captions to actual audio using transcription/timestamps or validated script timing.
9. FFmpeg worker normalizes resolution, fps, pixel format and audio, trims and concatenates clips, applies readable burned-in captions, mixes music/voice and loudness, writes final MP4 and poster. No copyrighted music without rights.
10. QC: ffprobe checks playable file, 1080x1920, 30 fps, codecs, duration and audio; inspect caption timing, visual continuity, glitches and story clarity. Automated semantic checks are advisory. Human review before publishing. Failed QC never becomes ready.
11. Export MP4, cover PNG, SRT, metadata JSON/TXT, script and optional ZIP. Metadata includes audience classification suggestion and synthetic content disclosure suggestion, with owner confirmation for YouTube upload.
12. Finish the batch with success/failure/needs-review counts and reconciled usage. No automatic uploads or purchases.

State machine:
Batch: DRAFT -> ANALYZED -> AWAITING_APPROVAL -> QUEUED -> RUNNING -> COMPLETED / PARTIAL / FAILED / CANCELLED.
Short: QUEUED -> SCRIPTING -> REFERENCES -> GENERATING -> AUDIO -> ASSEMBLING -> QC -> READY / NEEDS_REVIEW / FAILED / CANCELLED.
A pause stops new submissions, not necessarily running external jobs; disclose whether provider cancellation is supported.

## 5. Data model and endpoints

Tables: users, batches, inspirations, shorts, characters, scenes, assets, generation_jobs, spend_ledger, exports, audit_events.
Every record belongs to an owner/batch as appropriate. Unique job key per scene + stage + attempt; store provider request IDs, prompt and model versions, costs, retries, timestamps, output checksums and error codes. Transactional reservation and spend settlement prevent parallel jobs overshooting the authorized budget; when a provider charge cannot be bounded, require explicit approval or block that job. Reconcile estimates with actual billing when available.

Proposed routes:
- POST /api/uploads (or signed upload session)
- POST /api/batches
- POST /api/batches/:id/analyze
- POST /api/batches/:id/approve-and-start
- GET /api/batches/:id
- POST /api/batches/:id/pause|resume|cancel
- GET /api/shorts/:id
- POST /api/scenes/:id/retry
- POST /api/webhooks/video (if needed)
- POST /api/internal/render-result (authenticated worker callback)
- GET /api/shorts/:id/export
- GET /api/batches/:id/export

Validate with Zod; protect against unauthorized asset access, SSRF when fetching media, upload abuse, replayed callbacks and prompt injection. Rate-limit writes. Logs must not contain secrets or signed URL credentials.

## 6. Repository layout

    app/                     Next.js UI and route handlers
    components/              Dashboard, upload, production board, player
    lib/ai/                  Model discovery, prompts, schemas, provider adapters
    lib/db/                  Schema, queries, migrations
    lib/storage/             Private asset storage
    lib/budget/              Estimates, reservations, reconciliation
    lib/production/          Domain types, status transitions, QC rules
    workflows/               Batch and short workflows
    workers/render/          Dockerfile, FFmpeg and ffprobe rendering service
    tests/                   Unit, integration, end-to-end, fixtures
    docs/                    Architecture, decisions and runbooks
    .github/workflows/       CI (lint, typecheck, tests, build)
    .env.example             Variable names only, no secrets
    README.md                Product overview and setup
    ROADMAP.md               This document

Environment variables to define when implementing: DATABASE_URL, AI_GATEWAY_API_KEY (only if needed), storage credentials depending on provider, AUTH_SECRET, owner allowlist, render worker URL and shared signing secret. Document exact names after selecting libraries. Pin dependency versions; validate required env at startup. CI uses mock providers and never spends media credits.

## 7. Build milestones and acceptance gates

### M0 — Foundation (P0)
- [ ] Scaffold Next.js + TypeScript + Tailwind, lint/format/test scripts, CI, environment example, README, local setup.
- [ ] Owner authentication, Postgres migrations, private storage adapter and deployment configuration.
- [ ] Mock media provider and fixture files for cost-free local tests.
- Gate: dashboard boots, CI passes, unauthorized users cannot access assets.

### M1 — Screenshot to production plan (P0)
- [ ] Upload, vision detection and editable grid preview.
- [ ] Structured concept/story/storyboard schemas; character bible; prompt versioning.
- [ ] Cost estimator, model capability discovery, batch approval.
- Gate: a 25-card fixture returns 25 correct candidate boxes (or flags ambiguous cards); every selected card has a unique valid storyboard and no paid media calls occur in dry-run.

### M2 — One actual Short (P0)
- [ ] Character references and scene images, reference video provider adapter and durable job handling.
- [ ] Voice/audio and captions.
- [ ] FFmpeg worker and QC; downloadable MP4, poster and metadata.
- Gate: one approved original short passes technical checks and owner visual review. Record actual cost, latency, quality and retry rate. Do not scale until this gate passes.

### M3 — Durable batch engine (P0)
- [ ] Parent/child workflows, bounded concurrency, persisted job IDs, idempotency, retries, cancel/pause/resume and spend ledger.
- [ ] Progress UI and failed-scene regeneration.
- Gate: 3-short live batch after authorization; 25-short mocked batch; duplicate callback and forced interruption tests; successful restart without duplicate paid calls. Budget cap enforced.

### M4 — Production library (P1)
- [ ] Preview, metadata editing, ZIP exports, filters, search, archive/delete, posted state and retention controls.
- [ ] Operational dashboards, cost reporting, error handling and alerting.
- Gate: approved 25-short live batch within an explicitly authorized budget, partial failure isolated, every READY export downloadable.

### M5 — Optimization (P2)
- [ ] Reusable character and location library, model quality/cost comparisons, shot-specific routing, low-resolution drafts.
- [ ] Optional Three.js/Blender procedural renderer and additional video provider adapters.
- [ ] Optional manual-approved YouTube integration, if separately requested.
- Gate: measured improvements in cost per accepted minute and quality without repetitive content.

## 8. Cost and operational controls

Illustrative workload: 25 shorts x 30s = 750 seconds of finished footage. At five generated scenes each, 125 initial video jobs, plus image references, audio, retries, storage and rendering. Budget is model-dependent; no fixed price assumed. Estimate from actual model billing units (seconds/resolution/requests), reserve a configurable retry allowance and display the upper estimate before approval. Default production cap is zero until owner authorizes a batch. No automatic top-ups, model upgrades or paid fallback beyond approval.

Quality metrics: accepted clips / total clips, successful exports, cost per accepted short, cost per finished minute, retry rate, continuity issues, time to completion. Track actuals rather than promise throughput.

## 9. Development rules for coding agents

Read ROADMAP.md and inspect current branch before coding. Work milestone by milestone in feature branches with small PRs; protect main through reviews and CI. Prefer a working end-to-end vertical slice over a polished mock dashboard. Mock mode must be clearly labeled. No invented API methods, model IDs or success statuses. Test current SDK contracts and verify provider access before spending. Never commit secrets, user screenshots or generated videos. Do not publish, deploy paid infrastructure or spend credits without explicit approval. Document blockers and decisions; do not declare a milestone complete unless its gate passes.

First implementation task: M0 plus a minimal M1 dry-run upload-to-storyboard vertical slice. Then test one real Short with an approved budget before expanding.

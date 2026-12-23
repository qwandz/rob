# ROB · Storyboard studio

Private, single-owner dry run. See [ROADMAP.md](ROADMAP.md) for the full plan.

## Start locally

Use Node 24 and npm. From this checkout in PowerShell run

    npm ci
    Copy-Item .env.example .env.local
    notepad .env.local

Set ROB_OWNER_PASSWORD to a unique random password of at least 16 ASCII characters. Save, then run `npm run dev`. Open http://localhost:3000 and use **owner** and that password. Missing configuration locks the studio. Use HTTPS outside localhost. Close the private browser session to clear cached Basic credentials.

Paste, drop or choose a cropped grid up to 10 MB and 24 MP. Verify row and column estimates (1–10 each, fallback 5). Equal cells include gutters. Changing dimensions clears edits. Select cards, add short concepts and export JSON before refreshing. Screenshots and drafts stay in memory until you explicitly save a snapshot. No upload endpoint, provider calls, spend or publishing. Mock pitches use card position and typed concepts, with repeating templates. English OCR is available. The mock planner does not interpret images.

## Local tools

- **Scan selected text** runs Tesseract in the browser, one selected cell at a time. Review confidence and use a suggestion or type an original concept. The app downloads its own worker, English data and engine from the same origin. npm run dev and npm run build prepare these assets automatically.
- **Save snapshot** creates a named copy in IndexedDB. This includes the screenshot, selection, text and edited scenes. These copies are unencrypted and accessible in the browser profile. Use a private device and delete snapshots you no longer need. Switching domains or clearing site data makes local drafts unavailable.
- **Download ZIP** exports a manifest and one folder per selected card with a storyboard, draft metadata and SRT captions. Timing follows scene boundaries. Review against real dialogue before posting. ZIP files exclude the screenshot and contain no rendered media.

## Verification and rollout

Run npm test, npm run build, then npm run lint (TypeScript). npm run format formats app and tests. CI uses the same Node version. For a private Vercel preview use the Next.js preset, set the owner secret separately in each environment and enable deployment protection. No deployment is required.

The initial SQL migration is for a future empty PostgreSQL database and is not run by the app. Durable storage, database integration, production access controls, AI planning and rendering remain open. Keep live generation disabled pending approval.

## 3D timing preview

Open a storyboard and choose **Render 3D draft**. The browser builds a silent 30-second vertical clip locally, with five fixed camera moves, a block courier and captions from the current dialogue fields. Use this to review pacing. The test animation does not interpret camera, prop, action or sound instructions. It is not a finished Short.

This preview needs WebGL 2 and a WebCodecs encoder (HTTPS or localhost). It targets H.264 MP4 and falls back to VP9 WebM. Drafts are 360 × 640 at 15 fps. Keep the tab open during encoding. Download before closing the dialog. Snapshots and ZIPs exclude rendered movies.

## Estimate video costs

From Review storyboards, expand Video cost estimate. The owner-only API checks the public Vercel AI Gateway catalog when requested. It filters advertised reference-to-video operations, six-second duration and 9:16 ratios. These independent fields cannot guarantee a combination works together. Only simple, unique resolution-specific rates are used. Compare the first attempt to three attempts per shot. Figures exclude all other charges and do not authorize any spend. No API key, prompt, screenshot or user credentials are sent to the catalog.

After building, run `node tests/check-access.mjs` to exercise anonymous and owner requests against an isolated production server on port 3169.

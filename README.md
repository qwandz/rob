# ROB · Storyboard studio

Private, single-owner dry run. See [ROADMAP.md](ROADMAP.md) for the full plan.

## Start locally

Use Node 24 and npm. From this checkout in PowerShell run

    npm ci
    Copy-Item .env.example .env.local
    notepad .env.local

Set ROB_OWNER_PASSWORD to a unique random password of at least 16 ASCII characters. Save, then run `npm run dev`. Open http://localhost:3000 and use **owner** and that password. Missing configuration locks the studio. Use HTTPS outside localhost. Close the private browser session to clear cached Basic credentials.

Paste, drop or choose a cropped grid up to 10 MB and 24 MP. Verify row and column estimates (1–10 each, fallback 5). Equal cells include gutters. Changing dimensions clears edits. Select cards, add short concepts and export JSON before refreshing. Screenshots and drafts live only in tab memory. No upload endpoint, provider calls, spend or publishing. Mock pitches use card position and typed concepts, with repeating templates. No OCR or semantic image understanding.

## Verification and rollout

Run npm test, npm run build, then npm run lint (TypeScript). npm run format formats app and tests. CI uses the same Node version. For a private Vercel preview use the Next.js preset, set the owner secret separately in each environment and enable deployment protection. No deployment is required.

The initial SQL migration is for a future empty PostgreSQL database and is not run by the app. Durable storage, database integration, production access controls, AI planning and rendering remain open. Keep live generation disabled pending approval.

# SignalPM AI

From customer conversations to product decisions.

[Open the portfolio demo](https://signalpm-ai.vercel.app). Nexora AI is fictional. All 150 records, metadata, scores and precomputed classifications in that workspace are illustrative. Explore Overview → Top pain points → Product Roadmap → Generate / edit PRD. Ask AI in the demo uses curated question patterns and counts from the dataset.

## Run on Windows

Use Node 24 or newer and npm. Open a VS Code terminal in the project directory.

    npm.cmd ci
    npm.cmd run dev -- -H 127.0.0.1

Open http://127.0.0.1:3000. Stop an existing server with Ctrl+C or use port 3001 by adding -p 3001. For a production run use npm.cmd run build then npm.cmd start -- -H 127.0.0.1.

## Private setup

1. Use .env.local in the project root. If missing, copy .env.example. Never paste secrets into chat or commit the local file.
2. In [Google Cloud](https://console.cloud.google.com/apis/library/youtube.googleapis.com), enable YouTube Data API v3. Under [Credentials](https://console.cloud.google.com/apis/credentials) create an API key, restrict it to YouTube Data API v3 and set YOUTUBE_API_KEY.
3. Create a [Gemini API key](https://aistudio.google.com/apikey) and set GEMINI_API_KEY. Default GEMINI_MODEL is gemini-3.5-flash-lite. Verify quotas and data use terms before processing real feedback. Calls can incur charges.
4. Optional cloud snapshots require a [Supabase project](https://supabase.com/dashboard). Run schema.sql once in SQL Editor. Set SUPABASE_URL to the project URL and SUPABASE_SERVICE_ROLE_KEY to a backend secret or service role key from project API settings. Set ACCESS_CODE to a long random password from a password manager. Keep this code private. Changing it changes which snapshots are visible.
5. Restart the local server. On Vercel use [project environment variables](https://vercel.com/sawyeem/signalpm-ai/settings/environment-variables), set ACCESS_CODE and desired server keys for Production, then redeploy with npx.cmd vercel@latest deploy --prod. Without ACCESS_CODE hosted private operations stay disabled. Never prefix these variables with NEXT_PUBLIC_.
6. If locked, open Settings and unlock with ACCESS_CODE. Choose Start Analysis from the demo, fill in company and product, and optionally add up to five YouTube video links. Without links, create the workspace and add authorized text or public/sample.csv. Use Sync Now for manual collection and Start Analysis for any pending feedback. Switch products using the sidebar workspace selector. Open Settings to save or restore Supabase snapshots. Restore overwrites matching local IDs.

## Boundaries

- Next.js App Router, TypeScript, Tailwind, a local shadcn-style Radix/CVA button, Lucide, Recharts, Zod, Gemini and Supabase. Single operator prototype. Browser localStorage persists unencrypted records on this device. Use a private browser profile, clear site data after use and avoid sensitive records. No multi-user accounts, tenant roles, scheduled ingestion, cloud deletion UI or ongoing retention automation. Delete snapshots manually in Supabase. Disconnect clears source configuration and retains existing records.
- Only YouTube is wired for live ingestion. Latest 50 top-level comments per video per sync. No replies, historical pagination or reconciliation of upstream edits/deletions. Use only authorized material and follow provider retention and deletion rules. Live YouTube rows are excluded from inbox CSV export. Deduplication uses platform and external ID, falling back to normalized text. Other platform URLs are metadata.
- Analysis uses 12-record batches, first 2,500 characters per record. Ask AI considers the first 200 records and 550 characters each. Heuristic redaction catches common emails, URLs, handles and numbers but cannot guarantee anonymity. De-identify before importing. Feedback is untrusted and the model has no tools. Exact quotes and IDs are checked programmatically. Review semantic support and proposed solutions yourself. Counts are per record, multiple themes allowed. Periods end at the newest record. Roadmap requires two matching mentions. RICE inputs are estimates. PRDs use editable templates.
- Server limits are in-memory per instance, 40 calls per minute per bucket, with separate snapshot writes. Configure provider budgets before exposure. The access code is a single operator gate. Use proper authentication and tenant-level authorization before handling customer data.
- Run Evaluations sends only IDs and text for 30 independently hand-labeled synthetic examples in app/evaluation.ts. No model scores are seeded. Count accuracy compares predicted theme counts with six known totals. Citation and quote metrics apply after validation. Unsupported claims are approximated by incorrect or unquoted themes. This does not assess every assertion.

## Verification

    npm.cmd test
    npm.cmd run build
    node smoke.mjs http://127.0.0.1:3000
    node public-test.mjs

The Edge smoke test needs a running unlocked local server and mocks provider routes after testing real UI and browser storage. The API unit tests mock upstream HTTP. The public test checks the deployed demo and anonymous denial. Real integrations require credentials and a separate live trial.

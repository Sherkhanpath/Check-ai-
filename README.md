# synmole

Prove requirements in code.

Next.js frontend for synmole. The UI talks only to the main FastAPI backend. It does not call the AI service and it does not use fixture data for product records.

## Setup

```powershell
cd C:\Users\HP\Desktop\Projects\synmole-app
npm install
Copy-Item .env.example .env.local
```

`.env.local` should contain:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

Do not put database URLs, JWT secrets, or the AI service key in any `NEXT_PUBLIC_*` variable.

## Run

Start `synmole-api` on port 8000 and `synmole-ai` on port 8001 first.

```powershell
npm run dev
```

Open http://localhost:3000. Unauthenticated users are redirected to `/login`.

```powershell
npm run build
npx tsc --noEmit
```

## Workflow

1. Register or sign in.
2. Create a project and upload a source ZIP on Project Connect. A typed local folder path is stored for reference only.
3. Upload a PDF or DOCX BRD. The API stores the file, then extracts requirements.
4. Start Comparison to queue an analysis job. Progress comes from job polling.
5. Review requirements, evidence, and the report. Refreshing the browser reloads persisted records.

## Honest limitations

- Email verification and password reset are unavailable because no email provider is configured.
- PDF export is not implemented. JSON export downloads the persisted report.
- Without a configured AI provider, classification stays evidence-conservative and typically returns `UNVERIFIED` or `MISSING`.
- Localhost runtime checks are not performed.

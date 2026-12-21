# Proposed FastAPI contract

Paths are relative to NEXT_PUBLIC_API_BASE_URL. Requests and responses use JSON except the upload request. GET requests have no body. Use ISO 8601 timestamps and integer percentages. The single local workspace owns the active project and latest report. Models correspond to types/index.ts.

| Method | Path | Request | Success response |
|---|---|---|---|
| GET | /api/projects/current | — | Connection |
| POST | /api/projects/connect | Project | Connection |
| POST | /api/brd/upload | multipart/form-data with file field (PDF or DOCX) | Upload |
| GET | /api/requirements | — | Requirement[] for latest analysis |
| GET | /api/requirements/{id} | — | Requirement or 404 mapped to null |
| POST | /api/analysis/run | Analysis | Run after completion |
| GET | /api/reports | — | Run[] newest first, up to five |
| GET | /api/reports/{id} | — | Report, accepting latest as an ID |

The server retains the current upload for the next analysis. The brd field identifies its filename. Filtering, sorting and pagination happen in the browser. Export is UI only. Return a JSON detail string on errors and reject failed requests in the service layer.

## JSON examples

Each top-level key below names a model. Send the value directly without a wrapper. Collections are shortened for readability.

```json
{
 "Project":{"name":"Leave","path":"D:/leave","frontend":"http://localhost:3000","backend":"http://localhost:8000"},
 "Connection":{"project":{"name":"Leave","path":"D:/leave","frontend":"http://localhost:3000","backend":"http://localhost:8000"},"files":248,"stack":["Next.js","FastAPI","PostgreSQL"],"tree":{"app/":["page.tsx"]}},
 "Upload":{"name":"Leave.pdf","size":26800,"sections":["Authentication — Employee sign-in"]},
 "Analysis":{"project":{"name":"Leave","path":"D:/leave","frontend":"http://localhost:3000","backend":"http://localhost:8000"},"brd":"Leave.pdf"},
 "Run":{"project":{"name":"Leave","path":"D:/leave","frontend":"http://localhost:3000","backend":"http://localhost:8000"},"brd":"Leave.pdf","id":"5","date":"2026-12-19T05:00:00Z","coverage":67,"status":"Completed"},
 "Requirement":{"id":"REQ-001","title":"Employee sign-in","description":"Authenticate employees with a work email and password.","module":"Authentication","priority":"High","status":"Matched","aiReason":"The handler verifies employee credentials.","evidence":[{"filePath":"routes/authentication.py","lineStart":20,"lineEnd":21,"snippet":"def login():\n    verify_credentials()"}],"localhostCheck":{"url":"http://localhost:3000/login","found":true,"note":"Page rendered successfully."}},
 "Report":{"run":{"project":{"name":"Leave","path":"D:/leave","frontend":"http://localhost:3000","backend":"http://localhost:8000"},"brd":"Leave.pdf","id":"5","date":"2026-12-19T05:00:00Z","coverage":67,"status":"Completed"},"items":[],"modules":[{"name":"Authentication","coverage":63}],"summary":"Core leave submission is implemented.","gaps":["Half-day leave"]}
}
```

Upload size is in bytes. Report.items contains the full Requirement array. Priority accepts High, Medium or Low. Status accepts Matched, Partial or Missing. Missing items have an empty evidence array. Line ranges are inclusive.

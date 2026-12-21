# BRD Compare AI

Local Next.js App Router frontend for comparing a leave management BRD with an existing project. Use Node.js 24 and npm.

```sh
npm install
npm run dev
```

Open http://localhost:3000. The root redirects to /dashboard. Run `npm run build` to verify production compilation.

## Try a comparison

Select Run New Analysis, test the prefilled connection, continue to BRD Upload and select a nonempty PDF or DOCX. Start Comparison opens the report after five simulated stages. Open a result to view evidence. Requirements supports sorting, pagination and combined filters.

All connection results, extracted content, code evidence and localhost previews are simulated. The app never reads project directories, sends files or calls the supplied URLs. Export displays a toast. The current project and five latest runs are stored in sessionStorage. Close the tab to reset. Each document uses the same sample analysis. Coverage is rounded from (matched + partial × 0.5) / total × 100. Module coverage uses the same rule.

## Structure

- app/ contains routes, root layout and Tailwind styles
- components/ contains layout, charts, reusable UI including a customized shadcn-style Button, report, requirement and upload views
- hooks/ contains asynchronous loading logic
- data/ contains typed fixtures
- services/ implements the mock API boundary
- types/ defines request and response models
- lib/ contains shared display constants and utilities

## FastAPI integration

Keep NEXT_PUBLIC_USE_MOCK=true in .env.local while using fixtures. Implement the service methods in services/index.ts using fetch and api.base, following API_CONTRACT.md. Branch on api.mock if keeping both implementations. Set NEXT_PUBLIC_API_BASE_URL to the FastAPI origin and NEXT_PUBLIC_USE_MOCK=false after implementation. Restart Next.js. The flag alone does not install a network client. These values are public. Allow the frontend origin in FastAPI CORS settings. Keep the project backend URL separate from the comparison service origin.

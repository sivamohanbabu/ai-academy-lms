# AI Academy LMS — High-Level Architecture (HLD) & IIS 8.5 Deployment Guide

## 1. High-Level Architecture Diagram

```mermaid
flowchart LR
  User["Authenticated / Unauthenticated Browser"] -->|"HTTPS / HTTP :80"| IIS["Windows Server IIS 8.5 (URL Rewrite + ARR)"]

  subgraph Edge["IIS 8.5 Static & Reverse Proxy Layer"]
    IIS -->|"Static SPA + .mjs / .wasm MIME"| Dist["client/dist (React 18 + PDF.js Worker)"]
    IIS -->|"/api/* Rewrite"| API
    IIS -->|"/uploads/* & /covers/* Rewrite"| StaticAssets
  end

  subgraph Backend["Node.js + Express Server (:5000)"]
    API["Express Router + requireAuth JWT Gate"] --> Auth["/api/auth/* (bcrypt + JWT)"]
    API --> Modules["/api/modules/* & /api/progress"]
    API --> Multer["Multer Upload Pipeline"]
    API --> Copilot["/api/chat Context Copilot"]
    StaticAssets["express.static (/uploads & /covers)"]
  end

  subgraph Persistence["SQLite3 WAL & Local Filesystem"]
    DB[("server/ai_academy.sqlite (WAL + FK ON)")]
    Disk["server/uploads/*.pdf & server/covers/*.svg"]
  end

  Auth --> DB
  Modules --> DB
  Copilot --> DB
  Multer --> Disk
  Multer --> DB
  StaticAssets --> Disk
```

## 2. Layer Specifications & Component Boundaries

### 2.1 Edge & Reverse Proxy Layer (`client/public/web.config`)
- **IIS 8.5 Static Hosting:** Serves the compiled Vite SPA bundle (`client/dist/`), including `pdf.worker.min.js` for PDF.js v3.11.174.
- **MIME Type Hardening:** Explicitly removes and re-registers `.mjs` (`application/javascript`), `.wasm` (`application/wasm`), and `.json` (`application/json`) to prevent IIS 404.3 / 500.19 MIME errors.
- **ARR Reverse Proxy:** Forwards `/api/*`, `/uploads/*`, and `/covers/*` to `http://127.0.0.1:5000` while preserving query strings and upstream JSON error payloads (`<httpErrors existingResponse="PassThrough" />`).
- **SPA Fallback:** Rewrites non-file, non-directory routes (such as `/login`, `/learn/1`, `/studio`, `/architecture`) to `/index.html` so React Router v6 handles client-side navigation.
- **Upload Limit:** Increases IIS `maxAllowedContentLength` to `104857600` bytes (100 MB) to match Multer PDF upload tolerances.

### 2.2 React v6 Frontend (`client/src/`)
- **Strict Authentication Gate (`ProtectedRoute.jsx`):** Verifies the JWT session via `GET /api/auth/me` on boot. Unauthenticated users attempting to visit `/`, `/learn/:moduleId`, `/studio`, or `/architecture` are redirected to `/login`.
- **First Page — Authenticated AI Catalog (`CatalogPage.jsx`):**
  - `NeuralHeroThree.jsx` (`three@0.181.0`): Interactive WebGL neural particle & synapse banner with strict cleanup on unmount (animation frame cancellation, listener removal, geometry/material disposal, `renderer.dispose()`, and canvas DOM removal).
  - `AiModuleCard.jsx`: Udemy-style module cards displaying dummy SVG covers (until custom assets are uploaded), AI stack badges, difficulty, ratings, student progress bars, and classroom launch links.
- **Split-Screen PDF Classroom (`ClassroomPage.jsx` & `PdfLessonViewer.jsx`):**
  - Uses `pdfjs-dist@3.11.174` configured with local `/pdf.worker.min.js`.
  - Renders HiDPI PDF pages on `<canvas>` with page navigation, zoom controls, lesson overview tabs, curriculum sidebar, and debounced `POST /api/progress` tracking.
- **Authenticated AI Copilot (`AiCopilotChatbot.jsx`):**
  - Mounted strictly inside `AuthenticatedLayout` (never rendered on `/login`).
  - Pops up personalized greeting `"Hi <Username>! How can I help you today?"` and stays synchronized with `copilotContext` (`moduleId`, `lessonId`, `currentPage`).
- **Instructor Upload Studio (`StudioPage.jsx`):**
  - Multipart forms to create AI modules, upload `.pdf` lessons into `server/uploads/`, and replace dummy SVG covers.
- **Inside Architecture View (`ArchitecturePage.jsx`):**
  - Interactive in-app HLD explorer displaying live `/api/health` telemetry, layer contracts, and relational schema.

### 2.3 Backend API & Auth Enforcement (`server/server.js`)
- **Authentication:** Passwords hashed with `bcryptjs` (cost 10); sessions signed with HS256 JWT (24h expiry).
- **Authorization Middleware (`requireAuth`):** Every protected endpoint (`/api/modules*`, `/api/progress`, `/api/chat`, `/api/auth/me`) validates `Authorization: Bearer <token>` and resolves the user row from SQLite before executing handlers.
- **Upload Pipeline:** `multer.diskStorage` sanitizes filenames and restricts lesson uploads to `.pdf` (up to 50 MB) and cover uploads to `.png/.jpg/.jpeg/.webp/.svg`.

### 2.4 Persistence & Auto-Seeding (`server/db.js`)
- **Database Engine:** `better-sqlite3` backed by `server/ai_academy.sqlite`.
- **Pragmas:** `PRAGMA journal_mode = WAL;`, `PRAGMA foreign_keys = ON;`, `PRAGMA synchronous = NORMAL;`.
- **Tables:** `users`, `modules`, `lessons`, `student_progress` (unique constraint on `(user_id, lesson_id)`).
- **Idempotent Auto-Seed Transaction:** On first startup, atomically creates demo Student/Instructor accounts, 6 AI tech-stack modules (*Python & Scikit-Learn*, *PyTorch & CUDA*, *Hugging Face & LoRA*, *LangChain & Vector DBs*, *Agentic AI & MCP*, *Docker, vLLM & NVIDIA DGX*), 6 dummy SVG covers in `server/covers/`, and 18 valid multi-page PDF 1.4 documents in `server/uploads/`.

---

## 3. Request & Response Flows

1. **Authentication Flow:** `POST /api/auth/login` -> bcrypt verify -> returns `{ token, user }` -> stored in `localStorage` -> `GET /api/auth/me` validates session on reload.
2. **Catalog Load:** `GET /api/modules` (Bearer JWT) -> SQLite aggregates lesson counts & per-user `student_progress` -> renders 6 AI stack cards.
3. **Classroom & Progress Sync:** `GET /api/modules/:id` -> loads ordered lessons + `last_page` -> `PdfLessonViewer` fetches `/uploads/<file>.pdf` -> page/completion updates `POST /api/progress` -> `INSERT ... ON CONFLICT DO UPDATE` in `student_progress`.
4. **Copilot Context Query:** `POST /api/chat` with `{ message, moduleId, lessonId, currentPage }` -> backend fetches active module/lesson concepts from SQLite -> returns grounded reply referencing `req.user.username` and active PDF lesson.

---

## 4. Windows Server IIS 8.5 Deployment & Permissions Runbook

### Step 1: Install IIS Modules
1. Enable **IIS 8.5** role (`Web-Server`, `Web-Static-Content`, `Web-Http-Errors`).
2. Install **URL Rewrite 2.1** and **Application Request Routing (ARR) 3.0**.
3. Open **IIS Manager** -> Server Node -> **Application Request Routing Cache** -> **Server Proxy Settings...** -> check **Enable proxy** -> Apply.

### Step 2: Build Frontend & Deploy Site Root
```powershell
cd C:\apps\ai-academy-lms\client
npm install
npm run build
```
Point the IIS Website Physical Path to `C:\apps\ai-academy-lms\client\dist` (which automatically includes `web.config` and `pdf.worker.min.js` copied from `client/public/`).

### Step 3: Run Node.js Backend as a Windows Service
```powershell
cd C:\apps\ai-academy-lms\server
npm install
# Using NSSM (Non-Sucking Service Manager):
nssm install AIAcademyAPI "C:\Program Files\nodejs\node.exe" "C:\apps\ai-academy-lms\server\server.js"
nssm set AIAcademyAPI AppDirectory "C:\apps\ai-academy-lms\server"
nssm set AIAcademyAPI AppEnvironmentExtra "PORT=5000" "JWT_SECRET=replace-with-strong-secret"
nssm start AIAcademyAPI
```

### Step 4: Windows NTFS Folder Permissions
Grant **Modify** permissions to the service account running `AIAcademyAPI` (e.g., `NT AUTHORITY\LOCAL SERVICE` or dedicated service account) on:
- `C:\apps\ai-academy-lms\server\` (for `ai_academy.sqlite`, `-wal`, and `-shm` files)
- `C:\apps\ai-academy-lms\server\uploads\` (for Multer PDF/cover writes)
- `C:\apps\ai-academy-lms\server\covers\` (for auto-generated dummy SVG covers)

Grant **Read & Execute** to `IIS_IUSRS` on `C:\apps\ai-academy-lms\client\dist\`.

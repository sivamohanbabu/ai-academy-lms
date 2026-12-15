# AI Academy LMS — Detailed System Architecture (HLD & LLD)

> **Repository:** `sivamohanbabu/ai-academy-lms`
> **Stack:** React 18 (Vite) · React Router v6 (`^6.28.0`) · Tailwind CSS · Framer Motion · Three.js (`0.181.0`) · PDF.js (`3.11.174`) · Node.js + Express + Multer · SQLite3 (`better-sqlite3` WAL) · Windows Server IIS 8.5 (URL Rewrite + ARR)

---

## 1. High-Level Architecture Diagram

```mermaid
flowchart LR
  Browser["Client Browser (React 18 SPA)"] -->|"HTTP/HTTPS :80/:443"| IIS["Windows Server IIS 8.5 (URL Rewrite 2.1 + ARR 3.0)"]

  subgraph EdgeLayer["IIS 8.5 Edge & Static Hosting Layer"]
    IIS -->|"Static Assets + .mjs / .wasm MIME"| Dist["client/dist/ (Vite Bundle + pdf.worker.min.js + web.config)"]
    IIS -->|"Proxy /api/*"| ExpressRouter
    IIS -->|"Proxy /uploads/* & /covers/*"| StaticServer
  end

  subgraph AppServer["Node.js + Express Backend (127.0.0.1:5000)"]
    ExpressRouter["Express App + CORS + JSON Parser"] --> AuthGate["requireAuth JWT Middleware"]
    ExpressRouter --> PublicAuth["POST /api/auth/login & /register, GET /api/health"]
    AuthGate --> CatalogAPI["GET /api/modules & /api/modules/:id"]
    AuthGate --> ProgressAPI["POST /api/progress"]
    AuthGate --> StudioAPI["Multer Upload Pipeline (/modules, /lessons, /cover)"]
    AuthGate --> CopilotAPI["POST /api/chat (Context-Aware AI Copilot)"]
    StaticServer["express.static (/uploads with Accept-Ranges, /covers)"]
  end

  subgraph PersistenceLayer["SQLite3 WAL & Local Filesystem Storage"]
    SQLite[("server/ai_academy.sqlite (WAL Mode + Foreign Keys ON)")]
    UploadsFS["server/uploads/*.pdf & custom covers"]
    CoversFS["server/covers/*.svg (Auto-Generated Dummy Covers)"]
  end

  PublicAuth --> SQLite
  CatalogAPI --> SQLite
  ProgressAPI --> SQLite
  CopilotAPI --> SQLite
  StudioAPI --> SQLite
  StudioAPI --> UploadsFS
  StaticServer --> UploadsFS
  StaticServer --> CoversFS
```

---

## 2. Component Boundaries & Layer Specifications

### 2.1 Edge & Reverse Proxy Layer (`client/public/web.config`)
- **Static SPA Delivery:** Serves the compiled Vite production artifacts from `client/dist/` including `index.html`, hashed JS/CSS chunks, and `pdf.worker.min.js`.
- **MIME Type Hardening:** Explicitly removes and re-adds `.mjs` (`application/javascript`), `.wasm` (`application/wasm`), and `.json` (`application/json`) so IIS 8.5 serves modern ES modules and WebAssembly assets without 404.3 or duplicate-entry 500.19 errors.
- **Reverse Proxy Rules (ARR):**
  - `^api/(.*)` -> `http://127.0.0.1:5000/api/{R:1}` (`appendQueryString="true"`)
  - `^uploads/(.*)` -> `http://127.0.0.1:5000/uploads/{R:1}`
  - `^covers/(.*)` -> `http://127.0.0.1:5000/covers/{R:1}`
- **SPA Fallback:** Any request not matching a physical file (`IsFile` negated), directory (`IsDirectory` negated), or `/api|/uploads|/covers` prefix rewrites to `/index.html` for React Router v6 resolution.
- **Pass-Through Error Handling & Upload Limits:** `<httpErrors existingResponse="PassThrough" />` preserves JSON error bodies (`401`, `400`, `404`) from Express, and `maxAllowedContentLength="104857600"` allows PDF uploads up to 100 MB through IIS.

### 2.2 Frontend Presentation Layer (`client/src/`)
- **Strict Authentication Gate (`ProtectedRoute.jsx` + `AuthContext.jsx`):**
  - Reads JWT from `localStorage` (`ai_academy_token`) and validates on boot via `GET /api/auth/me`.
  - Unauthenticated requests to `/`, `/learn/:moduleId`, `/studio`, or `/architecture` redirect immediately to `/login`.
  - `authFetch` injects `Authorization: Bearer <token>` on every API call and automatically logs out on HTTP `401`.
- **First Page — Authenticated Catalog (`CatalogPage.jsx`):**
  - **`NeuralHeroThree.jsx` (`three@0.181.0`):** Renders a 72-node WebGL synaptic particle network with pointer parallax and responsive resize handling. On component unmount, cancels `requestAnimationFrame`, removes DOM listeners, calls `.dispose()` on `Points`/`LineSegments` geometries and materials, calls `renderer.dispose()`, and detaches the `<canvas>` node.
  - **`AiModuleCard.jsx`:** Udemy-style cards featuring FontAwesome stack icons, dummy-visual indicator badges (`is_dummy_cover`), difficulty, ratings, enrollments, and per-user lesson completion progress bars.
- **Split-Screen PDF Classroom (`ClassroomPage.jsx` & `PdfLessonViewer.jsx`):**
  - Uses `pdfjs-dist@3.11.174` with `GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js'` (copied from `node_modules` into `client/public/`).
  - Renders HiDPI `<canvas>` pages with `devicePixelRatio` scaling, active `renderTask.cancel()` + `loadingTask.destroy()` lifecycle guards, zoom controls, page navigation, lesson notes tab, and curriculum sidebar.
  - Reports page transitions (debounced) and manual completion toggles to `POST /api/progress`.
- **Authenticated AI Learning Copilot (`AiCopilotChatbot.jsx`):**
  - Mounted exclusively inside `AuthenticatedLayout` in `App.jsx` (never mounted on `/login`).
  - Displays a personalized popup greeting (`"Hi <Username>! How can I help you today?"`) and reads live `copilotContext` (`moduleId`, `moduleTitle`, `lessonId`, `lessonTitle`, `currentPage`) from `AuthContext`.
- **Instructor Upload Studio (`StudioPage.jsx`):**
  - Provides multipart form workflows to create new AI modules, upload `.pdf` lessons to `server/uploads/`, and replace auto-generated dummy SVG covers with custom artwork.
- **Inside Architecture View (`ArchitecturePage.jsx`):**
  - Interactive in-app HLD explorer displaying live `/api/health` telemetry, layer contracts, relational schema, and IIS 8.5 runbook.

### 2.3 Backend API & Ingestion Layer (`server/server.js`)
- **Single-Host Binding:** Listens on `127.0.0.1:5000` (configurable via `HOST` and `PORT`) behind IIS ARR or Vite dev proxy.
- **Auth Enforcement (`requireAuth`):** Verifies HS256 JWT tokens (`jsonwebtoken`) and loads the corresponding `users` row from SQLite before dispatching protected handlers.
- **Multer Storage Engine:** Sanitizes filenames with timestamp prefixes, stores uploads in `server/uploads/`, enforces a 50 MB size ceiling, and restricts `/api/modules/:id/lessons` strictly to `.pdf` files.
- **Static Asset Headers:** Serves `/uploads` with `Accept-Ranges: bytes` and `Content-Type: application/pdf` for streaming PDF.js byte-range requests.

---

## 3. Sequence Flows

### 3.1 Strict Authentication & Catalog Boot Flow
```mermaid
sequenceDiagram
  participant U as Browser
  participant R as ProtectedRoute
  participant API as Express (:5000)
  participant DB as SQLite3 (WAL)

  U->>R: Navigate to "/"
  R->>API: GET /api/auth/me (if token exists)
  alt Missing or Invalid Token
    API-->>R: 401 Unauthorized
    R-->>U: Redirect to /login
    U->>API: POST /api/auth/login (identifier, password)
    API->>DB: SELECT user + bcrypt.compareSync()
    API-->>U: 200 { token, user }
  end
  U->>API: GET /api/modules (Bearer JWT)
  API->>DB: Query modules + COUNT(lessons) + COUNT(student_progress)
  API-->>U: 200 { modules[] }
  U-->>U: Mount CatalogPage + NeuralHeroThree + AiCopilotChatbot ("Hi <Username>!")
```

### 3.2 Split-Screen PDF Classroom & Copilot Context Flow
```mermaid
sequenceDiagram
  participant U as Student Browser
  participant PDF as PdfLessonViewer (PDF.js 3.11.174)
  participant API as Express (:5000)
  participant DB as SQLite3 (WAL)

  U->>API: GET /api/modules/:id (Bearer JWT)
  API->>DB: Query module + ordered lessons + student_progress
  API-->>U: 200 { module, lessons }
  U->>API: GET /uploads/<lesson>.pdf
  API-->>PDF: 200 application/pdf (Accept-Ranges: bytes)
  PDF-->>U: Render HiDPI canvas via /pdf.worker.min.js
  U->>API: POST /api/progress { moduleId, lessonId, completed, lastPage, totalPages }
  API->>DB: UPSERT student_progress ON CONFLICT(user_id, lesson_id)
  API-->>U: 200 { progressPercent, completedLessons }
  U->>API: POST /api/chat { message, moduleId, lessonId, currentPage }
  API->>DB: Fetch active module + lesson key_concepts
  API-->>U: 200 { reply, contextUsed }
```

---

## 4. Database Schema & Persistence Rules (`server/db.js`)

### 4.1 Entity-Relationship Diagram
```mermaid
erDiagram
  users ||--o{ modules : "creates"
  users ||--o{ student_progress : "tracks"
  modules ||--|{ lessons : "contains"
  modules ||--o{ student_progress : "aggregates"
  lessons ||--o{ student_progress : "records"

  users {
    INTEGER id PK
    TEXT username UK
    TEXT email UK
    TEXT password_hash
    TEXT role
    DATETIME created_at
  }
  modules {
    INTEGER id PK
    TEXT slug UK
    TEXT title
    TEXT subtitle
    TEXT stack
    TEXT level
    TEXT instructor
    REAL duration_hours
    REAL rating
    INTEGER enrolled_count
    TEXT cover_url
    INTEGER is_dummy_cover
    TEXT summary
    INTEGER created_by FK
    DATETIME created_at
  }
  lessons {
    INTEGER id PK
    INTEGER module_id FK
    TEXT title
    INTEGER lesson_order
    INTEGER duration_minutes
    TEXT pdf_url
    TEXT pdf_filename
    TEXT summary
    TEXT key_concepts
    DATETIME created_at
  }
  student_progress {
    INTEGER id PK
    INTEGER user_id FK
    INTEGER module_id FK
    INTEGER lesson_id FK
    INTEGER completed
    INTEGER last_page
    INTEGER total_pages
    DATETIME updated_at
  }
```

### 4.2 SQLite3 Pragmas & Auto-Seeding Rules
- **File Location:** `server/ai_academy.sqlite` (auto-created on first require of `server/db.js`).
- **Mandatory Pragmas:**
  - `PRAGMA journal_mode = WAL;` — enables concurrent reads during progress writes and uploads.
  - `PRAGMA foreign_keys = ON;` — enforces cascading deletes (`ON DELETE CASCADE` on `lessons` and `student_progress`).
  - `PRAGMA synchronous = NORMAL;` — optimal durability/throughput balance for WAL mode.
- **Atomic Idempotent Seeding:** If `users` or `modules` is empty on boot, a `db.transaction()` seeds:
  - 2 accounts (`AlexMercer` / `Academy@2026`, `DrMayaLin` / `Studio@2026`)
  - 6 AI stack modules (*Python & Scikit-Learn*, *PyTorch & CUDA*, *Hugging Face & LoRA*, *LangChain & Vector DBs*, *Agentic AI & MCP*, *Docker, vLLM & NVIDIA DGX*)
  - 6 dummy SVG cover files in `server/covers/<slug>.svg` (`is_dummy_cover = 1`)
  - 18 valid 3-page PDF 1.4 documents in `server/uploads/<slug>-lesson-<1..3>.pdf` with exact `xref` byte offsets.

---

## 5. Backend API Contract Matrix (`server/server.js`)

| Method & Path | Auth | Purpose | Persistence / Storage |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Public | Health check & DB row counts | Reads `modules`, `lessons` |
| `POST /api/auth/register` | Public | Register student/instructor, return JWT | Inserts into `users` |
| `POST /api/auth/login` | Public | Authenticate via username/email + bcrypt | Reads `users` |
| `GET /api/auth/me` | `requireAuth` | Verify JWT and return profile | Reads `users` |
| `GET /api/modules` | `requireAuth` | List all modules + user progress % | Reads `modules`, `lessons`, `student_progress` |
| `GET /api/modules/:id` | `requireAuth` | Module metadata + ordered lessons + progress | Reads `modules`, `lessons`, `student_progress` |
| `POST /api/modules` | `requireAuth` | Create module + optional cover/PDF | Writes `modules`, `lessons`, `server/uploads/` or `server/covers/` |
| `POST /api/modules/:id/cover` | `requireAuth` | Replace dummy cover (`is_dummy_cover = 0`) | Writes `server/uploads/`, updates `modules` |
| `POST /api/modules/:id/lessons` | `requireAuth` | Upload `.pdf` lesson via Multer | Writes `server/uploads/*.pdf`, inserts `lessons` |
| `POST /api/progress` | `requireAuth` | Upsert completion & last PDF page | Upserts `student_progress` |
| `POST /api/chat` | `requireAuth` | Context-aware AI Copilot reply | Reads `modules`, `lessons` |

---

## 6. Windows Server IIS 8.5 Deployment & Permissions Runbook

### 6.1 IIS Prerequisites
1. Install Windows Server IIS 8.5 features (`Web-Server`, `Web-Static-Content`, `Web-Http-Errors`, `Web-Filtering`).
2. Install **URL Rewrite 2.1** and **Application Request Routing (ARR) 3.0**.
3. Open **IIS Manager** -> Server Node -> **Application Request Routing Cache** -> **Server Proxy Settings...** -> check **Enable proxy** -> click **Apply**.

### 6.2 Build Frontend & Configure IIS Site
```powershell
cd C:\apps\ai-academy-lms\client
npm install
npm run build
```
Set the IIS Site **Physical Path** to `C:\apps\ai-academy-lms\client\dist`. Vite automatically copies `client/public/web.config` and `client/public/pdf.worker.min.js` into `client/dist/`.

### 6.3 Run Node.js Backend as a Persistent Windows Service
```powershell
cd C:\apps\ai-academy-lms\server
npm install
nssm install AIAcademyAPI "C:\Program Files\nodejs\node.exe" "C:\apps\ai-academy-lms\server\server.js"
nssm set AIAcademyAPI AppDirectory "C:\apps\ai-academy-lms\server"
nssm set AIAcademyAPI AppEnvironmentExtra "HOST=127.0.0.1" "PORT=5000" "JWT_SECRET=replace-with-32-char-random-secret"
nssm start AIAcademyAPI
```

### 6.4 Windows NTFS Folder Permissions
Grant **Modify** NTFS permissions to the Windows Service account running `AIAcademyAPI` on:
- `C:\apps\ai-academy-lms\server\` (allows creating/updating `ai_academy.sqlite`, `-wal`, and `-shm`)
- `C:\apps\ai-academy-lms\server\uploads\` (allows Multer PDF & custom cover writes)
- `C:\apps\ai-academy-lms\server\covers\` (allows auto-generated dummy SVG writes)

Grant **Read & Execute** NTFS permissions to `IIS_IUSRS` on `C:\apps\ai-academy-lms\client\dist\`.

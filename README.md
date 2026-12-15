# AI Academy LMS

Full-stack **AI Learning Management System** built with **React (Vite)**, **React Router v6**, **Tailwind CSS**, **Framer Motion**, **Three.js r181**, **PDF.js v3.11.174**, **Node.js + Express + Multer**, **SQLite3 (`better-sqlite3` in WAL mode)**, and **Windows Server IIS 8.5** reverse proxy configuration.

## Key Features
- **Strict Authentication Gate (`/login`):** Unauthenticated visitors are redirected to `/login` before accessing the catalog, classroom, studio, or architecture inspector.
- **First Page — 3D Neural Catalog (`/`):** Interactive Three.js r181 neural network banner (with full WebGL disposal on unmount) and Udemy-style AI Tech-Stack cards across:
  - *Python & Scikit-Learn*
  - *PyTorch & CUDA*
  - *Hugging Face & LoRA*
  - *LangChain & Vector DBs*
  - *Agentic AI & MCP*
  - *Docker, vLLM & NVIDIA DGX*
- **Split-Screen PDF Classroom (`/learn/:moduleId`):** PDF.js 3.11.174 canvas renderer using local `/pdf.worker.min.js`, zoom/page controls, lesson notes tabs, curriculum sidebar, and persistent SQLite progress tracking.
- **Authenticated AI Learning Copilot:** Mounts only after login, greets `"Hi <Username>! How can I help you today?"`, and answers questions using active module, lesson, and PDF page context.
- **Instructor Upload Studio (`/studio`):** Create new AI modules, upload `.pdf` lessons to `server/uploads/`, and replace auto-generated dummy SVG covers.
- **Inside Architecture (`/architecture` & `ARCHITECTURE.md`):** Live in-app HLD topology explorer and full Windows Server IIS 8.5 deployment documentation.

## Quick Start (Local Development)

```bash
# 1. Install dependencies
npm run install:all

# 2. Start Express + SQLite3 WAL backend (auto-creates & seeds ai_academy.sqlite)
npm run dev:server

# 3. Start Vite React frontend (in another terminal)
npm run dev:client
```

### Seeded Demo Accounts
- **Student:** `AlexMercer` / `Academy@2026`
- **Instructor:** `DrMayaLin` / `Studio@2026`

## Production Build & IIS 8.5
See [ARCHITECTURE.md](./ARCHITECTURE.md) and [`client/public/web.config`](./client/public/web.config) for IIS 8.5 URL Rewrite, ARR reverse proxy rules, `.mjs`/`.wasm` MIME types, and Windows service setup.

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const DATA_DIR = __dirname;
const DB_PATH = path.join(DATA_DIR, 'ai_academy.sqlite');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const COVERS_DIR = path.join(DATA_DIR, 'covers');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(COVERS_DIR, { recursive: true });

const db = new Database(DB_PATH);

// Mandatory SQLite3 production pragmas: WAL concurrency & relational integrity
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'instructor', 'admin')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS modules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    stack TEXT NOT NULL,
    level TEXT NOT NULL DEFAULT 'Intermediate',
    instructor TEXT NOT NULL,
    duration_hours REAL NOT NULL DEFAULT 6.5,
    rating REAL NOT NULL DEFAULT 4.9,
    enrolled_count INTEGER NOT NULL DEFAULT 1240,
    cover_url TEXT NOT NULL,
    is_dummy_cover INTEGER NOT NULL DEFAULT 1,
    summary TEXT NOT NULL,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS lessons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    lesson_order INTEGER NOT NULL DEFAULT 1,
    duration_minutes INTEGER NOT NULL DEFAULT 25,
    pdf_url TEXT NOT NULL,
    pdf_filename TEXT NOT NULL,
    summary TEXT NOT NULL,
    key_concepts TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS student_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    completed INTEGER NOT NULL DEFAULT 0,
    last_page INTEGER NOT NULL DEFAULT 1,
    total_pages INTEGER NOT NULL DEFAULT 1,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, lesson_id)
  );

  CREATE INDEX IF NOT EXISTS idx_lessons_module ON lessons(module_id, lesson_order);
  CREATE INDEX IF NOT EXISTS idx_progress_user_module ON student_progress(user_id, module_id);
`);

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function generateDummyCoverSvg({ slug, stack, title, accentFrom, accentTo, badgeCode }) {
  const safeStack = escapeXml(stack);
  const safeTitle = escapeXml(title);
  const safeBadge = escapeXml(badgeCode);
  const words = safeTitle.split(' ');
  const line1 = words.slice(0, 3).join(' ');
  const line2 = words.slice(3).join(' ');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
  <defs>
    <linearGradient id="bg-${slug}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#070c18"/>
      <stop offset="55%" stop-color="${accentFrom}"/>
      <stop offset="100%" stop-color="${accentTo}"/>
    </linearGradient>
    <pattern id="grid-${slug}" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="800" height="450" fill="url(#bg-${slug})"/>
  <rect width="800" height="450" fill="url(#grid-${slug})"/>
  <circle cx="670" cy="110" r="145" fill="rgba(255,255,255,0.06)"/>
  <circle cx="670" cy="110" r="95" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.5" stroke-dasharray="6 6"/>
  <line x1="530" y1="110" x2="770" y2="110" stroke="rgba(255,255,255,0.15)" stroke-width="1"/>
  <line x1="670" y1="20" x2="670" y2="230" stroke="rgba(255,255,255,0.15)" stroke-width="1"/>
  <rect x="40" y="36" width="230" height="30" rx="15" fill="rgba(6,9,19,0.72)" stroke="rgba(255,255,255,0.22)"/>
  <text x="56" y="56" fill="#e2e8f0" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700" letter-spacing="1.2">DUMMY COVER ASSET</text>
  <rect x="615" y="74" width="110" height="72" rx="14" fill="rgba(6,9,19,0.75)" stroke="rgba(255,255,255,0.28)"/>
  <text x="670" y="119" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="28" font-weight="800">${safeBadge}</text>
  <text x="42" y="248" fill="#7dd3fc" font-family="Inter, Arial, sans-serif" font-size="17" font-weight="700" letter-spacing="1.5">${safeStack.toUpperCase()}</text>
  <text x="42" y="298" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="800">${line1}</text>
  <text x="42" y="342" fill="#e2e8f0" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="700">${line2}</text>
  <rect x="42" y="382" width="330" height="32" rx="8" fill="rgba(6,9,19,0.58)"/>
  <text x="56" y="403" fill="#cbd5e1" font-family="monospace" font-size="13">AI Academy LMS • Upload custom asset in Studio</text>
</svg>`;

  const filename = `${slug}.svg`;
  const filePath = path.join(COVERS_DIR, filename);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, svg, 'utf8');
  }
  return `/covers/${filename}`;
}

function escapePdfText(text) {
  return String(text)
    .replace(/[^\x20-\x7E]/g, '-')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text, maxChars = 76) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      if (current) lines.push(current);
      current = w;
    } else {
      current = current ? `${current} ${w}` : w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a valid multi-page PDF 1.4 file with exact xref byte offsets
 * so PDF.js 3.11.174 renders all pages natively without external PDF libraries.
 */
function buildSamplePdfBuffer({ moduleTitle, stack, lessonTitle, lessonOrder, summary, keyConcepts }) {
  const conceptsList = keyConcepts.split(',').map((s) => s.trim()).filter(Boolean);

  const pagesContent = [
    // Page 1: Lesson Title & Architectural Overview
    [
      '0.05 0.09 0.18 rg 0 700 612 92 re f',
      '1 1 1 rg BT /F2 11 Tf 48 762 Td (AI ACADEMY LMS // OFFICIAL MODULE CURRICULUM) Tj ET',
      `0.49 0.83 0.99 rg BT /F2 18 Tf 48 734 Td (${escapePdfText(stack.toUpperCase())}) Tj ET`,
      '0.12 0.16 0.24 rg BT /F2 13 Tf 48 666 Td (Module: ' + escapePdfText(moduleTitle) + ') Tj ET',
      `0.06 0.09 0.16 rg BT /F2 20 Tf 48 634 Td (Lesson ${lessonOrder}: ${escapePdfText(lessonTitle)}) Tj ET`,
      '0.22 0.74 0.97 rg 48 618 516 2 re f',
      '0.15 0.2 0.3 rg BT /F2 12 Tf 48 588 Td (1. Executive Summary & Learning Objectives) Tj ET',
      ...wrapText(summary, 78).map(
        (line, idx) =>
          `0.2 0.25 0.33 rg BT /F1 11 Tf 48 ${564 - idx * 17} Td (${escapePdfText(line)}) Tj ET`
      ),
      '0.15 0.2 0.3 rg BT /F2 12 Tf 48 450 Td (2. Core Engineering Concepts Covered) Tj ET',
      ...conceptsList.slice(0, 6).map(
        (concept, idx) =>
          `0.1 0.35 0.55 rg BT /F1 11 Tf 60 ${424 - idx * 20} Td ([*] ${escapePdfText(concept)}) Tj ET`
      ),
      '0.45 0.52 0.62 rg BT /F1 9 Tf 48 44 Td (Page 1 of 3 | Rendered via PDF.js 3.11.174 | Ask AI Copilot for interactive Q&A) Tj ET',
    ].join('\n'),

    // Page 2: Deep Dive Architecture & Implementation Pattern
    [
      '0.05 0.09 0.18 rg 0 742 612 50 re f',
      `1 1 1 rg BT /F2 12 Tf 48 762 Td (${escapePdfText(moduleTitle)} - Lesson ${lessonOrder}: Technical Deep Dive) Tj ET`,
      '0.06 0.09 0.16 rg BT /F2 14 Tf 48 704 Td (System Architecture & Production Design Pattern) Tj ET',
      '0.95 0.97 0.99 rg 48 530 516 156 re f',
      '0.78 0.84 0.92 RG 1 w 48 530 516 156 re S',
      '0.15 0.23 0.36 rg BT /F3 10 Tf 60 662 Td (# Production Reference Blueprint) Tj ET',
      `0.15 0.23 0.36 rg BT /F3 10 Tf 60 644 Td (stack_domain = "${escapePdfText(stack)}") Tj ET`,
      `0.15 0.23 0.36 rg BT /F3 10 Tf 60 626 Td (lesson_focus = "${escapePdfText(lessonTitle)}") Tj ET`,
      '0.15 0.23 0.36 rg BT /F3 10 Tf 60 608 Td (pipeline = validate_inputs() >> transform_tensors() >> evaluate_metrics()) Tj ET',
      '0.15 0.23 0.36 rg BT /F3 10 Tf 60 590 Td (observability = trace_latency(p99_ms=42, throughput_rps=1280)) Tj ET',
      '0.15 0.23 0.36 rg BT /F3 10 Tf 60 572 Td (assert pipeline.is_deterministic() and pipeline.memory_safe()) Tj ET',
      '0.06 0.09 0.16 rg BT /F2 13 Tf 48 492 Td (Key Engineering Trade-offs & Guardrails) Tj ET',
      ...wrapText(
        `When implementing ${lessonTitle} within ${stack}, prioritize deterministic reproducibility, bounded memory allocation, and explicit telemetry boundaries before scaling horizontally across worker nodes or GPUs.`,
        78
      ).map(
        (line, idx) =>
          `0.2 0.25 0.33 rg BT /F1 11 Tf 48 ${468 - idx * 18} Td (${escapePdfText(line)}) Tj ET`
      ),
      '0.45 0.52 0.62 rg BT /F1 9 Tf 48 44 Td (Page 2 of 3 | AI Academy LMS Engineering Workbook) Tj ET',
    ].join('\n'),

    // Page 3: Hands-On Lab Checklist & Copilot Prompt Ideas
    [
      '0.05 0.09 0.18 rg 0 742 612 50 re f',
      `1 1 1 rg BT /F2 12 Tf 48 762 Td (${escapePdfText(lessonTitle)} - Verification & Lab Checklist) Tj ET`,
      '0.06 0.09 0.16 rg BT /F2 14 Tf 48 700 Td (Hands-On Lab Verification Steps) Tj ET',
      '0.2 0.25 0.33 rg BT /F1 11 Tf 48 670 Td (1. Reproduce baseline metrics and verify dataset/tensor shapes before training or serving.) Tj ET',
      '0.2 0.25 0.33 rg BT /F1 11 Tf 48 646 Td (2. Apply structured profiling to identify CPU/GPU bottlenecks or retrieval latency spikes.) Tj ET',
      '0.2 0.25 0.33 rg BT /F1 11 Tf 48 622 Td (3. Validate failure modes, schema constraints, and rollback/fallback behaviors.) Tj ET',
      '0.2 0.25 0.33 rg BT /F1 11 Tf 48 598 Td (4. Mark this lesson complete in the classroom sidebar once all checks pass.) Tj ET',
      '0.92 0.96 1.0 rg 48 430 516 130 re f',
      '0.22 0.74 0.97 RG 1.5 w 48 430 516 130 re S',
      '0.06 0.18 0.35 rg BT /F2 12 Tf 64 536 Td (Try Asking the AI Learning Copilot:) Tj ET',
      `0.12 0.24 0.42 rg BT /F1 11 Tf 64 510 Td (- "Explain the key trade-offs in ${escapePdfText(lessonTitle)}?") Tj ET`,
      `0.12 0.24 0.42 rg BT /F1 11 Tf 64 488 Td (- "How do ${escapePdfText(conceptsList.slice(0, 2).join(' and ') || stack)} work together?") Tj ET`,
      '0.12 0.24 0.42 rg BT /F1 11 Tf 64 466 Td (- "Give me a production readiness checklist for this lesson.") Tj ET',
      '0.45 0.52 0.62 rg BT /F1 9 Tf 48 44 Td (Page 3 of 3 | AI Academy LMS) Tj ET',
    ].join('\n'),
  ];

  const objects = [];
  // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold, 5: F3 Courier
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  const pageObjIds = pagesContent.map((_, idx) => 6 + idx * 2);
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pagesContent.length} >>\nendobj\n`
  );
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');
  objects.push('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n');

  pagesContent.forEach((stream, idx) => {
    const pageId = 6 + idx * 2;
    const contentId = pageId + 1;
    const streamBytes = Buffer.byteLength(stream, 'utf8');
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${streamBytes} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  });

  const chunks = ['%PDF-1.4\n'];
  const offsets = [0];
  let bytePos = Buffer.byteLength(chunks[0], 'utf8');

  for (const obj of objects) {
    offsets.push(bytePos);
    chunks.push(obj);
    bytePos += Buffer.byteLength(obj, 'utf8');
  }

  const xrefOffset = bytePos;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(xref, trailer);

  return Buffer.from(chunks.join(''), 'utf8');
}

function ensureSamplePdf(filename, meta) {
  const targetPath = path.join(UPLOADS_DIR, filename);
  if (!fs.existsSync(targetPath)) {
    const buffer = buildSamplePdfBuffer(meta);
    fs.writeFileSync(targetPath, buffer);
  }
  return `/uploads/${filename}`;
}

const SEED_MODULES = [
  {
    slug: 'python-scikit-learn',
    stack: 'Python & Scikit-Learn',
    title: 'Applied ML Pipelines & Feature Engineering',
    subtitle: 'Build leak-free ColumnTransformer pipelines, cross-validation harnesses, and calibrated gradient-boosted predictors.',
    level: 'Beginner -> Intermediate',
    instructor: 'Dr. Maya Lin',
    duration_hours: 7.5,
    rating: 4.9,
    enrolled_count: 3420,
    accentFrom: '#0f2f4a',
    accentTo: '#0c4a6e',
    badgeCode: 'SKL',
    summary:
      'Master production Scikit-Learn architectures including custom BaseEstimator transformers, target leakage prevention, hyperparameter search with HalvingRandomSearchCV, and model serialization.',
    lessons: [
      {
        title: 'Leak-Free Pipelines & ColumnTransformer Design',
        duration_minutes: 28,
        summary:
          'Learn why fitting scalers or imputers before train-test splits invalidates offline metrics, and compose reproducible scikit-learn Pipeline + ColumnTransformer graphs.',
        key_concepts: 'ColumnTransformer, StandardScaler, OneHotEncoder, Data Leakage Prevention, Pipeline Serialization',
      },
      {
        title: 'Ensemble Trees, Calibration & ROC/PR Trade-offs',
        duration_minutes: 34,
        summary:
          'Compare HistGradientBoostingClassifier and RandomForestClassifier on imbalanced tabular data with CalibratedClassifierCV and threshold tuning.',
        key_concepts: 'HistGradientBoosting, Platt Scaling, Isotonic Calibration, Precision-Recall AUC, StratifiedKFold',
      },
      {
        title: 'Custom Transformers & Model Drift Readiness',
        duration_minutes: 26,
        summary:
          'Implement custom scikit-learn estimators with BaseEstimator and TransformerMixin, plus schema assertions and joblib artifact versioning.',
        key_concepts: 'BaseEstimator, TransformerMixin, Feature Importance, PSI Drift Detection, Joblib Artifacts',
      },
    ],
  },
  {
    slug: 'pytorch-cuda',
    stack: 'PyTorch & CUDA',
    title: 'Deep Learning Internals & GPU Kernel Optimization',
    subtitle: 'Master autograd engines, mixed-precision AMP, torch.compile Inductor graphs, and DistributedDataParallel training.',
    level: 'Intermediate -> Advanced',
    instructor: 'Prof. Arjun Nair',
    duration_hours: 10.5,
    rating: 4.9,
    enrolled_count: 2890,
    accentFrom: '#3b1518',
    accentTo: '#7c2d12',
    badgeCode: 'GPU',
    summary:
      'Go beneath high-level training loops to understand CUDA streams, memory coalescing, BF16 automatic mixed precision, gradient checkpointing, and multi-GPU DDP synchronization.',
    lessons: [
      {
        title: 'Autograd Computation Graphs & Tensor Memory Layouts',
        duration_minutes: 32,
        summary:
          'Inspect dynamic DAG construction, stride arithmetic, contiguous views, and in-place operation pitfalls in PyTorch 2.x.',
        key_concepts: 'Autograd DAG, Tensor Strides, Contiguous Memory, Backward Hooks, VRAM Profiling',
      },
      {
        title: 'AMP Mixed Precision, FlashAttention & torch.compile',
        duration_minutes: 38,
        summary:
          'Accelerate transformer training 2.4x using torch.amp autocast(bfloat16), SDPA FlashAttention kernels, and Triton-backed torch.compile.',
        key_concepts: 'BF16 Autocast, GradScaler, FlashAttention SDPA, torch.compile, Triton Kernel Fusion',
      },
      {
        title: 'DistributedDataParallel & Activation Checkpointing',
        duration_minutes: 35,
        summary:
          'Scale training across GPUs with NCCL ring all-reduce, gradient accumulation, and activation recomputation under tight VRAM budgets.',
        key_concepts: 'DDP NCCL, All-Reduce Bucketing, Gradient Checkpointing, ZeroRedundancyOptimizer, Pin Memory',
      },
    ],
  },
  {
    slug: 'huggingface-lora',
    stack: 'Hugging Face & LoRA',
    title: 'Fine-Tuning Foundation Models with PEFT & QLoRA',
    subtitle: 'Adapt open-weight LLMs on consumer and enterprise GPUs using 4-bit NF4 quantization, LoRA adapters, and DPO.',
    level: 'Intermediate',
    instructor: 'Elena Rostova',
    duration_hours: 8.0,
    rating: 4.8,
    enrolled_count: 4110,
    accentFrom: '#3b2806',
    accentTo: '#713f12',
    badgeCode: 'LORA',
    summary:
      'Design end-to-end instruction tuning and preference alignment workflows using Hugging Face Transformers, Datasets, BitsAndBytes 4-bit NF4, PEFT LoRA, and TRL DPOTrainer.',
    lessons: [
      {
        title: 'Tokenizer Packing, Chat Templates & Dataset Curation',
        duration_minutes: 25,
        summary:
          'Format multi-turn instruction datasets with Jinja2 chat templates, loss masking on assistant tokens, and sequence packing.',
        key_concepts: 'Chat Templates, Assistant Loss Masking, Sequence Packing, BPE Tokenization, Hugging Face Datasets',
      },
      {
        title: 'LoRA Rank Math & 4-Bit NF4 QLoRA Mechanics',
        duration_minutes: 36,
        summary:
          'Understand low-rank matrix decomposition W + (alpha/r)*BA, double quantization, paged optimizers, and target module selection.',
        key_concepts: 'Low-Rank Adaptation, NF4 Quantization, Double Quantization, Alpha-to-Rank Ratio, PEFT Merge',
      },
      {
        title: 'Direct Preference Optimization (DPO) & Evaluation Harnesses',
        duration_minutes: 31,
        summary:
          'Align fine-tuned checkpoints using chosen/rejected preference pairs without a separate reward model and benchmark with lm-eval.',
        key_concepts: 'DPO Loss, Reference Policy KL, TRL SFTTrainer, Adapter Merging, SafeTensors',
      },
    ],
  },
  {
    slug: 'langchain-vector-dbs',
    stack: 'LangChain & Vector DBs',
    title: 'Production RAG Systems & Hybrid Semantic Search',
    subtitle: 'Architect chunking pipelines, HNSW vector indexes, BM25 fusion, cross-encoder reranking, and faithfulness evals.',
    level: 'Intermediate',
    instructor: 'Marcus Vance',
    duration_hours: 9.0,
    rating: 4.9,
    enrolled_count: 3780,
    accentFrom: '#06332c',
    accentTo: '#065f46',
    badgeCode: 'RAG',
    summary:
      'Move beyond naive vector similarity with hybrid dense+sparse retrieval, Reciprocal Rank Fusion, semantic chunking, metadata filtering, and RAGAS groundedness metrics.',
    lessons: [
      {
        title: 'Document Parsing, Semantic Chunking & Embedding Selection',
        duration_minutes: 29,
        summary:
          'Preserve document hierarchy, tables, and parent-child chunk context while benchmarking dense embedding dimensionality and cosine recall.',
        key_concepts: 'Parent-Child Chunking, Hierarchical Metadata, Bi-Encoder Embeddings, Cosine Similarity, Token Overlap',
      },
      {
        title: 'HNSW Vector Indexing & Hybrid BM25 + RRF Fusion',
        duration_minutes: 33,
        summary:
          'Tune HNSW efConstruction/M parameters and combine sparse lexical BM25 scores with dense embeddings via Reciprocal Rank Fusion.',
        key_concepts: 'HNSW Graph Index, BM25 Sparse Retrieval, Reciprocal Rank Fusion, Cross-Encoder Reranker, Metadata Pre-Filtering',
      },
      {
        title: 'LangChain LCEL Chains & Groundedness Evaluation',
        duration_minutes: 27,
        summary:
          'Compose deterministic LCEL runnable pipelines with structured citation outputs and automated faithfulness & context precision audits.',
        key_concepts: 'LCEL Runnables, Citation Grounding, Context Precision, Faithfulness Score, Hallucination Guardrails',
      },
    ],
  },
  {
    slug: 'agentic-ai-mcp',
    stack: 'Agentic AI & MCP',
    title: 'Autonomous Tool-Use Agents & Model Context Protocol',
    subtitle: 'Engineer stateful multi-agent graphs, deterministic tool schemas, human-in-the-loop gates, and MCP servers.',
    level: 'Advanced',
    instructor: 'Dr. Soren Kael',
    duration_hours: 9.5,
    rating: 5.0,
    enrolled_count: 2650,
    accentFrom: '#23164d',
    accentTo: '#4338ca',
    badgeCode: 'MCP',
    summary:
      'Design resilient agentic workflows with Model Context Protocol (MCP) tools/resources, bounded state machines, cycle guards, sandboxed execution, and trajectory evaluation.',
    lessons: [
      {
        title: 'Model Context Protocol (MCP) Architecture & Tool Contracts',
        duration_minutes: 30,
        summary:
          'Implement standardized MCP servers exposing typed JSON-Schema tools, read-only resources, and strict capability boundaries.',
        key_concepts: 'MCP Host-Client-Server, JSON-Schema Tool Contracts, Resources vs Tools, Stdio & SSE Transport, Least Privilege',
      },
      {
        title: 'Planner-Executor Loops, Memory & Reflection Guardrails',
        duration_minutes: 37,
        summary:
          'Build bounded ReAct and graph workflows with retry budgets, episodic state persistence, and deterministic loop-breaking conditions.',
        key_concepts: 'StateGraph Checkpointing, ReAct Reasoning Loop, Max-Step Budgets, Episodic Memory, Deterministic Tool Routing',
      },
      {
        title: 'Multi-Agent Orchestration & Trajectory Evaluation',
        duration_minutes: 32,
        summary:
          'Coordinate specialist subagents (research, coder, verifier) with isolated workspaces and score tool-call accuracy end-to-end.',
        key_concepts: 'Supervisor-Worker Pattern, Context Isolation, Human-in-the-Loop Approval, Trajectory Grading, Red-Teaming',
      },
    ],
  },
  {
    slug: 'docker-vllm-dgx',
    stack: 'Docker, vLLM & NVIDIA DGX',
    title: 'High-Throughput LLM Serving & Multi-GPU Inference',
    subtitle: 'Deploy PagedAttention vLLM engines in hardened GPU containers across multi-node NVIDIA DGX clusters.',
    level: 'Advanced',
    instructor: 'Elena Vance & Ops Team',
    duration_hours: 11.0,
    rating: 4.9,
    enrolled_count: 2140,
    accentFrom: '#102a1d',
    accentTo: '#15803d',
    badgeCode: 'DGX',
    summary:
      'Operate production LLM inference clusters with NVIDIA Container Toolkit, vLLM PagedAttention, continuous batching, tensor parallelism across NVLink, and Prometheus TTFT/TPOT SLOs.',
    lessons: [
      {
        title: 'CUDA Base Containers & NVIDIA Container Toolkit Hardening',
        duration_minutes: 28,
        summary:
          'Build slim multi-stage inference images with pinned CUDA runtime libraries, non-root users, and GPU device isolation.',
        key_concepts: 'Multi-Stage Dockerfile, NVIDIA Container Toolkit, CUDA Driver Compatibility, Non-Root GPU Containers, Image Digest Pinning',
      },
      {
        title: 'vLLM PagedAttention, Continuous Batching & KV Cache Sizing',
        duration_minutes: 40,
        summary:
          'Eliminate KV-cache memory fragmentation with PagedAttention block tables, prefix caching, and FP8/AWQ quantization.',
        key_concepts: 'PagedAttention, Continuous Batching, KV Cache Utilization, Automatic Prefix Caching, AWQ & FP8 Quantization',
      },
      {
        title: 'Tensor Parallelism on DGX NVLink & Latency SLO Telemetry',
        duration_minutes: 36,
        summary:
          'Configure tensor_parallel_size across 8x H100/A100 NVLink topologies and monitor Time-to-First-Token (TTFT) and TPOT.',
        key_concepts: 'Tensor Parallelism, NVLink Topology, TTFT & TPOT Metrics, OpenAI-Compatible Gateway, Autoscaling Queues',
      },
    ],
  },
];

function seedDatabaseIfEmpty() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  const moduleCount = db.prepare('SELECT COUNT(*) AS count FROM modules').get().count;

  if (userCount > 0 && moduleCount > 0) {
    return;
  }

  const seedTx = db.transaction(() => {
    let instructorId;
    if (userCount === 0) {
      const insertUser = db.prepare(
        'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)'
      );
      const studentHash = bcrypt.hashSync('Academy@2026', 10);
      const instructorHash = bcrypt.hashSync('Studio@2026', 10);

      insertUser.run('AlexMercer', 'alex@aiacademy.dev', studentHash, 'student');
      const res = insertUser.run('DrMayaLin', 'instructor@aiacademy.dev', instructorHash, 'instructor');
      instructorId = res.lastInsertRowid;
    } else {
      const existingInstructor = db
        .prepare("SELECT id FROM users WHERE role IN ('instructor', 'admin') LIMIT 1")
        .get();
      instructorId = existingInstructor ? existingInstructor.id : null;
    }

    if (moduleCount === 0) {
      const insertModule = db.prepare(`
        INSERT INTO modules (
          slug, title, subtitle, stack, level, instructor,
          duration_hours, rating, enrolled_count, cover_url, is_dummy_cover, summary, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const insertLesson = db.prepare(`
        INSERT INTO lessons (
          module_id, title, lesson_order, duration_minutes, pdf_url, pdf_filename, summary, key_concepts
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const mod of SEED_MODULES) {
        const coverUrl = generateDummyCoverSvg({
          slug: mod.slug,
          stack: mod.stack,
          title: mod.title,
          accentFrom: mod.accentFrom,
          accentTo: mod.accentTo,
          badgeCode: mod.badgeCode,
        });

        const modResult = insertModule.run(
          mod.slug,
          mod.title,
          mod.subtitle,
          mod.stack,
          mod.level,
          mod.instructor,
          mod.duration_hours,
          mod.rating,
          mod.enrolled_count,
          coverUrl,
          1,
          mod.summary,
          instructorId
        );

        const moduleId = modResult.lastInsertRowid;

        mod.lessons.forEach((lesson, idx) => {
          const order = idx + 1;
          const pdfFilename = `${mod.slug}-lesson-${order}.pdf`;
          const pdfUrl = ensureSamplePdf(pdfFilename, {
            moduleTitle: mod.title,
            stack: mod.stack,
            lessonTitle: lesson.title,
            lessonOrder: order,
            summary: lesson.summary,
            keyConcepts: lesson.key_concepts,
          });

          insertLesson.run(
            moduleId,
            lesson.title,
            order,
            lesson.duration_minutes,
            pdfUrl,
            pdfFilename,
            lesson.summary,
            lesson.key_concepts
          );
        });
      }
    }
  });

  seedTx();
}

seedDatabaseIfEmpty();

module.exports = {
  db,
  DB_PATH,
  UPLOADS_DIR,
  COVERS_DIR,
  generateDummyCoverSvg,
  ensureSamplePdf,
};

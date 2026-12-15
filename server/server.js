require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const {
  db,
  UPLOADS_DIR,
  COVERS_DIR,
  generateDummyCoverSvg,
} = require('./db');

const app = express();
const PORT = Number(process.env.PORT || 5000);
const HOST = process.env.HOST || '127.0.0.1';
const JWT_SECRET = process.env.JWT_SECRET || 'ai-academy-lms-enterprise-secret-2026';

app.use(cors());
app.use(express.json({ limit: '4mb' }));

// Static assets: PDFs, uploaded custom covers, and auto-generated dummy SVG covers
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    setHeaders: (res, filePath) => {
      res.setHeader('Accept-Ranges', 'bytes');
      if (filePath.endsWith('.pdf')) {
        res.setHeader('Content-Type', 'application/pdf');
      }
    },
  })
);
app.use('/covers', express.static(COVERS_DIR));

// Multer storage for PDF lessons and custom cover uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    cb(null, `${Date.now()}-${base || 'asset'}${ext}`);
  },
});

const uploadPdf = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const isPdf =
      file.mimetype === 'application/pdf' ||
      path.extname(file.originalname).toLowerCase() === '.pdf';
    if (!isPdf) {
      return cb(new Error('Only .pdf files are allowed for lesson uploads.'));
    }
    cb(null, true);
  },
});

const uploadMedia = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedExts = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.svg'];
    if (!allowedExts.includes(ext)) {
      return cb(new Error('Unsupported file extension.'));
    }
    cb(null, true);
  },
});

function signToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db
      .prepare('SELECT id, username, email, role, created_at FROM users WHERE id = ?')
      .get(decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'Invalid session user.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

function slugify(input) {
  return String(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

// ---------- Public Health & Auth Endpoints ----------

app.get('/api/health', (_req, res) => {
  const modulesCount = db.prepare('SELECT COUNT(*) AS count FROM modules').get().count;
  const lessonsCount = db.prepare('SELECT COUNT(*) AS count FROM lessons').get().count;
  res.json({
    status: 'ok',
    engine: 'sqlite3-wal',
    modulesCount,
    lessonsCount,
    uptimeSeconds: Math.round(process.uptime()),
  });
});

app.post('/api/auth/register', (req, res) => {
  const { username, email, password, role } = req.body || {};
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const cleanUsername = String(username).trim();
  const cleanEmail = String(email).trim().toLowerCase();
  const safeRole = role === 'instructor' ? 'instructor' : 'student';

  const existing = db
    .prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)')
    .get(cleanUsername, cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'Username or email is already registered.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare('INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(cleanUsername, cleanEmail, passwordHash, safeRole);

  const user = db
    .prepare('SELECT id, username, email, role, created_at FROM users WHERE id = ?')
    .get(info.lastInsertRowid);

  const token = signToken(user);
  res.status(201).json({ token, user });
});

app.post('/api/auth/login', (req, res) => {
  const { identifier, email, username, password } = req.body || {};
  const loginKey = String(identifier || email || username || '').trim();
  if (!loginKey || !password) {
    return res.status(400).json({ error: 'Username/email and password are required.' });
  }

  const userRow = db
    .prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)')
    .get(loginKey, loginKey);

  if (!userRow || !bcrypt.compareSync(password, userRow.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials. Please check your username/email and password.' });
  }

  const user = {
    id: userRow.id,
    username: userRow.username,
    email: userRow.email,
    role: userRow.role,
    created_at: userRow.created_at,
  };
  const token = signToken(user);
  res.json({ token, user });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// ---------- Protected Catalog, Classroom & Progress Endpoints ----------

app.get('/api/modules', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `
      SELECT
        m.*,
        (SELECT COUNT(*) FROM lessons l WHERE l.module_id = m.id) AS lesson_count,
        (
          SELECT COUNT(*) FROM student_progress sp
          WHERE sp.module_id = m.id AND sp.user_id = ? AND sp.completed = 1
        ) AS completed_lessons
      FROM modules m
      ORDER BY m.id ASC
      `
    )
    .all(req.user.id);

  const modules = rows.map((m) => ({
    ...m,
    is_dummy_cover: Boolean(m.is_dummy_cover),
    progress_percent:
      m.lesson_count > 0 ? Math.round((m.completed_lessons / m.lesson_count) * 100) : 0,
  }));

  res.json({ modules });
});

app.get('/api/modules/:id', requireAuth, (req, res) => {
  const moduleId = Number(req.params.id);
  const mod = db.prepare('SELECT * FROM modules WHERE id = ?').get(moduleId);
  if (!mod) {
    return res.status(404).json({ error: 'Module not found.' });
  }

  const lessons = db
    .prepare(
      `
      SELECT
        l.*,
        COALESCE(sp.completed, 0) AS completed,
        COALESCE(sp.last_page, 1) AS last_page,
        COALESCE(sp.total_pages, 1) AS total_pages,
        sp.updated_at AS progress_updated_at
      FROM lessons l
      LEFT JOIN student_progress sp
        ON sp.lesson_id = l.id AND sp.user_id = ?
      WHERE l.module_id = ?
      ORDER BY l.lesson_order ASC, l.id ASC
      `
    )
    .all(req.user.id, moduleId)
    .map((l) => ({
      ...l,
      completed: Boolean(l.completed),
    }));

  const completedCount = lessons.filter((l) => l.completed).length;
  const progressPercent =
    lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;

  res.json({
    module: {
      ...mod,
      is_dummy_cover: Boolean(mod.is_dummy_cover),
      lesson_count: lessons.length,
      completed_lessons: completedCount,
      progress_percent: progressPercent,
    },
    lessons,
  });
});

app.post(
  '/api/modules',
  requireAuth,
  uploadMedia.fields([
    { name: 'cover', maxCount: 1 },
    { name: 'pdf', maxCount: 1 },
  ]),
  (req, res) => {
    const {
      title,
      subtitle,
      stack,
      level,
      instructor,
      duration_hours,
      summary,
      initialLessonTitle,
      initialLessonConcepts,
    } = req.body || {};

    if (!title || !stack) {
      return res.status(400).json({ error: 'Module title and AI tech stack are required.' });
    }

    const baseSlug = slugify(`${stack}-${title}`) || `module-${Date.now()}`;
    const existingSlug = db.prepare('SELECT id FROM modules WHERE slug = ?').get(baseSlug);
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const coverFile = req.files?.cover?.[0];
    const pdfFile = req.files?.pdf?.[0];

    let coverUrl;
    let isDummyCover = 1;
    if (coverFile) {
      coverUrl = `/uploads/${coverFile.filename}`;
      isDummyCover = 0;
    } else {
      const paletteMap = [
        ['#0f2f4a', '#0c4a6e'],
        ['#23164d', '#4338ca'],
        ['#06332c', '#065f46'],
        ['#3b1518', '#7c2d12'],
      ];
      const [accentFrom, accentTo] = paletteMap[Math.floor(Math.random() * paletteMap.length)];
      coverUrl = generateDummyCoverSvg({
        slug,
        stack,
        title,
        accentFrom,
        accentTo,
        badgeCode: stack.slice(0, 3).toUpperCase(),
      });
    }

    const createTx = db.transaction(() => {
      const modRes = db
        .prepare(
          `
          INSERT INTO modules (
            slug, title, subtitle, stack, level, instructor, duration_hours,
            rating, enrolled_count, cover_url, is_dummy_cover, summary, created_by
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        )
        .run(
          slug,
          String(title).trim(),
          String(subtitle || `Hands-on engineering track for ${stack}`).trim(),
          String(stack).trim(),
          String(level || 'Intermediate').trim(),
          String(instructor || req.user.username).trim(),
          Number(duration_hours) || 6.0,
          5.0,
          1,
          coverUrl,
          isDummyCover,
          String(summary || `Comprehensive curriculum covering ${title} on ${stack}.`).trim(),
          req.user.id
        );

      const moduleId = modRes.lastInsertRowid;

      if (pdfFile) {
        db.prepare(
          `
          INSERT INTO lessons (
            module_id, title, lesson_order, duration_minutes, pdf_url, pdf_filename, summary, key_concepts
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `
        ).run(
          moduleId,
          String(initialLessonTitle || `${title} — Foundations PDF`).trim(),
          1,
          30,
          `/uploads/${pdfFile.filename}`,
          pdfFile.originalname,
          String(summary || `Core workbook for ${title}.`).trim(),
          String(initialLessonConcepts || `${stack}, Architecture, Production Lab`).trim()
        );
      }

      return moduleId;
    });

    const newId = createTx();
    const created = db.prepare('SELECT * FROM modules WHERE id = ?').get(newId);
    res.status(201).json({
      module: { ...created, is_dummy_cover: Boolean(created.is_dummy_cover) },
    });
  }
);

app.post('/api/modules/:id/cover', requireAuth, uploadMedia.single('cover'), (req, res) => {
  const moduleId = Number(req.params.id);
  const mod = db.prepare('SELECT * FROM modules WHERE id = ?').get(moduleId);
  if (!mod) {
    return res.status(404).json({ error: 'Module not found.' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'Cover image file is required.' });
  }

  const coverUrl = `/uploads/${req.file.filename}`;
  db.prepare('UPDATE modules SET cover_url = ?, is_dummy_cover = 0 WHERE id = ?').run(
    coverUrl,
    moduleId
  );
  const updated = db.prepare('SELECT * FROM modules WHERE id = ?').get(moduleId);
  res.json({
    module: { ...updated, is_dummy_cover: Boolean(updated.is_dummy_cover) },
  });
});

app.post('/api/modules/:id/lessons', requireAuth, uploadPdf.single('pdf'), (req, res) => {
  const moduleId = Number(req.params.id);
  const mod = db.prepare('SELECT * FROM modules WHERE id = ?').get(moduleId);
  if (!mod) {
    return res.status(404).json({ error: 'Target module not found.' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'A PDF file is required.' });
  }

  const { title, duration_minutes, summary, key_concepts } = req.body || {};
  if (!title) {
    return res.status(400).json({ error: 'Lesson title is required.' });
  }

  const maxOrderRow = db
    .prepare('SELECT COALESCE(MAX(lesson_order), 0) AS max_order FROM lessons WHERE module_id = ?')
    .get(moduleId);
  const nextOrder = (maxOrderRow?.max_order || 0) + 1;

  const pdfUrl = `/uploads/${req.file.filename}`;
  const info = db
    .prepare(
      `
      INSERT INTO lessons (
        module_id, title, lesson_order, duration_minutes, pdf_url, pdf_filename, summary, key_concepts
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `
    )
    .run(
      moduleId,
      String(title).trim(),
      nextOrder,
      Number(duration_minutes) || 25,
      pdfUrl,
      req.file.originalname,
      String(summary || `Uploaded PDF lesson for ${mod.title}.`).trim(),
      String(key_concepts || `${mod.stack}, PDF Study Guide`).trim()
    );

  const lesson = db.prepare('SELECT * FROM lessons WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ lesson });
});

app.post('/api/progress', requireAuth, (req, res) => {
  const { moduleId, lessonId, completed, lastPage, totalPages } = req.body || {};
  if (!moduleId || !lessonId) {
    return res.status(400).json({ error: 'moduleId and lessonId are required.' });
  }

  const lesson = db
    .prepare('SELECT id, module_id FROM lessons WHERE id = ? AND module_id = ?')
    .get(Number(lessonId), Number(moduleId));
  if (!lesson) {
    return res.status(404).json({ error: 'Lesson not found for module.' });
  }

  const existing = db
    .prepare('SELECT * FROM student_progress WHERE user_id = ? AND lesson_id = ?')
    .get(req.user.id, lesson.id);

  const nextCompleted =
    typeof completed === 'boolean' ? (completed ? 1 : 0) : existing ? existing.completed : 0;
  const nextPage = Math.max(1, Number(lastPage) || (existing ? existing.last_page : 1));
  const nextTotal = Math.max(1, Number(totalPages) || (existing ? existing.total_pages : 1));

  db.prepare(
    `
    INSERT INTO student_progress (user_id, module_id, lesson_id, completed, last_page, total_pages, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, lesson_id) DO UPDATE SET
      completed = excluded.completed,
      last_page = excluded.last_page,
      total_pages = excluded.total_pages,
      updated_at = CURRENT_TIMESTAMP
    `
  ).run(req.user.id, lesson.module_id, lesson.id, nextCompleted, nextPage, nextTotal);

  const stats = db
    .prepare(
      `
      SELECT
        (SELECT COUNT(*) FROM lessons WHERE module_id = ?) AS total_lessons,
        (SELECT COUNT(*) FROM student_progress WHERE user_id = ? AND module_id = ? AND completed = 1) AS completed_lessons
      `
    )
    .get(lesson.module_id, req.user.id, lesson.module_id);

  res.json({
    progress: {
      lessonId: lesson.id,
      moduleId: lesson.module_id,
      completed: Boolean(nextCompleted),
      lastPage: nextPage,
      totalPages: nextTotal,
      completedLessons: stats.completed_lessons,
      totalLessons: stats.total_lessons,
      progressPercent:
        stats.total_lessons > 0
          ? Math.round((stats.completed_lessons / stats.total_lessons) * 100)
          : 0,
    },
  });
});

// ---------- Protected AI Learning Copilot Context Handler ----------

function buildCopilotReply({ username, message, activeModule, activeLesson, allLessons, currentPage }) {
  const q = String(message || '').trim().toLowerCase();

  if (!activeModule) {
    const modules = db.prepare('SELECT id, stack, title, level FROM modules ORDER BY id ASC').all();
    const stackList = modules.map((m) => `• **${m.stack}**: ${m.title} (${m.level})`).join('\n');
    return {
      reply: `Hi ${username}! You're currently on the AI Academy catalog. Here are the active engineering tracks you can open right now:\n\n${stackList}\n\nClick any module card to launch the split-screen PDF classroom, or ask me which stack fits your goal!`,
      contextUsed: { scope: 'catalog', moduleCount: modules.length },
    };
  }

  const concepts = activeLesson
    ? activeLesson.key_concepts.split(',').map((c) => c.trim()).filter(Boolean)
    : [];

  let nextLesson = null;
  if (activeLesson && allLessons?.length) {
    const idx = allLessons.findIndex((l) => l.id === activeLesson.id);
    if (idx >= 0 && idx + 1 < allLessons.length) {
      nextLesson = allLessons[idx + 1];
    }
  }

  if (q.includes('quiz') || q.includes('test') || q.includes('check')) {
    return {
      reply: `Here is a quick 2-question mastery check for **${activeLesson ? activeLesson.title : activeModule.title}** (${activeModule.stack}):\n\n1. **Architecture Check:** Why does ${concepts[0] || activeModule.stack} matter when moving from prototype to production?\n2. **Failure Mode Check:** What guardrail prevents silent degradation when working with ${concepts[1] || 'this pipeline'}?\n\nReply with your thoughts and I'll review them against the lesson workbook!`,
      contextUsed: {
        moduleId: activeModule.id,
        moduleTitle: activeModule.title,
        lessonId: activeLesson?.id || null,
        lessonTitle: activeLesson?.title || null,
        currentPage: currentPage || 1,
      },
    };
  }

  if (q.includes('summary') || q.includes('summarize') || q.includes('tldr') || q.includes('overview')) {
    return {
      reply: `**Lesson Summary — ${activeLesson ? activeLesson.title : activeModule.title}**\n\n• **Tech Stack:** ${activeModule.stack}\n• **Core Objective:** ${activeLesson ? activeLesson.summary : activeModule.summary}\n• **Key Concepts:** ${concepts.join(' · ') || activeModule.stack}\n• **Current PDF Position:** Page ${currentPage || 1}\n\n${nextLesson ? `Up next: **Lesson ${nextLesson.lesson_order}: ${nextLesson.title}**.` : 'This is the capstone lesson in this module—mark it complete when ready!'}`,
      contextUsed: {
        moduleId: activeModule.id,
        moduleTitle: activeModule.title,
        lessonId: activeLesson?.id || null,
        lessonTitle: activeLesson?.title || null,
        currentPage: currentPage || 1,
      },
    };
  }

  if (q.includes('checklist') || q.includes('prod') || q.includes('deploy') || q.includes('best practice')) {
    return {
      reply: `**Production Checklist for ${activeModule.stack} (${activeLesson ? activeLesson.title : activeModule.title}):**\n\n1. **Contract & Schema Validation:** Enforce strict input/output boundaries for ${concepts[0] || activeModule.stack}.\n2. **Resource & Latency Budgets:** Profile memory/VRAM and P99 latency before scaling concurrency.\n3. **Observability & Reproducibility:** Pin versions, log deterministic traces, and validate ${concepts[1] || 'eval metrics'} continuously.\n4. **Graceful Degradation:** Implement explicit timeouts and fallback paths on external/model calls.`,
      contextUsed: {
        moduleId: activeModule.id,
        moduleTitle: activeModule.title,
        lessonId: activeLesson?.id || null,
        lessonTitle: activeLesson?.title || null,
        currentPage: currentPage || 1,
      },
    };
  }

  return {
    reply: `Great question, ${username}! Looking at **${activeModule.title}** (*${activeModule.stack}*)${activeLesson ? ` — specifically **Lesson ${activeLesson.lesson_order}: ${activeLesson.title}** (PDF page ${currentPage || 1})` : ''}:\n\n${activeLesson ? activeLesson.summary : activeModule.summary}\n\n**Key engineering pillars to focus on here:**\n${concepts.map((c) => `• **${c}**`).join('\n') || `• **${activeModule.stack}**`}\n\nAsk me to **"summarize this lesson"**, generate a **"mastery quiz"**, or give you a **"production checklist"** tailored to this PDF!`,
    contextUsed: {
      moduleId: activeModule.id,
      moduleTitle: activeModule.title,
      lessonId: activeLesson?.id || null,
      lessonTitle: activeLesson?.title || null,
      currentPage: currentPage || 1,
    },
  };
}

app.post('/api/chat', requireAuth, (req, res) => {
  const { message, moduleId, lessonId, currentPage } = req.body || {};
  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: 'Chat message cannot be empty.' });
  }

  const activeModule = moduleId
    ? db.prepare('SELECT * FROM modules WHERE id = ?').get(Number(moduleId))
    : null;
  const allLessons = activeModule
    ? db
        .prepare('SELECT * FROM lessons WHERE module_id = ? ORDER BY lesson_order ASC, id ASC')
        .all(activeModule.id)
    : [];
  const activeLesson = lessonId
    ? allLessons.find((l) => l.id === Number(lessonId)) || null
    : allLessons[0] || null;

  const result = buildCopilotReply({
    username: req.user.username,
    message,
    activeModule,
    activeLesson,
    allLessons,
    currentPage: Number(currentPage) || 1,
  });

  res.json(result);
});

// Error handler for Multer / JSON errors
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError || err) {
    return res.status(400).json({ error: err.message || 'Upload or request error.' });
  }
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, HOST, () => {
  console.log(`AI Academy LMS backend listening on http://${HOST}:${PORT}`);
});

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();

// CORS middleware (frontend on localhost:19006, server on localhost:3001)
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

app.use(express.json({ limit: '10mb' }));

const SAVE_DIR = path.resolve('C:\\Lern\\4english\\LuuCacBoTuVungVaoDay');

// ─── Helpers ────────────────────────────────────────────────

function sanitizeFileName(name) {
  return (
    name
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/\s+/g, '-')
      .trim() || `vocabulary-set-${Date.now()}`
  );
}

function formatDate(value) {
  if (!value) return 'Chưa có';
  const d = new Date(typeof value === 'number' ? value : value);
  if (isNaN(d.getTime())) return 'Chưa có';
  return d.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
}

function getMemoryText(level) {
  switch (level) {
    case 1: return '1 - Mới học / nhớ yếu';
    case 2: return '2 - Nhớ sơ';
    case 3: return '3 - Nhớ tạm';
    case 4: return '4 - Nhớ khá';
    case 5: return '5 - Nhớ tốt';
    case 6: return '6 - Nhớ sâu';
    default: return '0 - Chưa học';
  }
}

// ─── Markdown Builder ───────────────────────────────────────

function buildMarkdown(set) {
  const words = set.words || [];
  const title = set.title || set.name || 'Không tên';
  const source = set.category || set.source || 'Tự tạo';

  let md = '';
  md += `# ${title}\n\n`;
  md += `Nguồn: ${source}\n`;
  md += `Ngày tạo: ${formatDate(set.createdAt || Date.now())}\n`;
  md += `Cập nhật lần cuối: ${formatDate(Date.now())}\n`;
  md += `Tổng số từ: ${words.length}\n`;

  // Summary stats
  const learnedCount = words.filter((w) => (w.memoryLevel || 0) > 0 && !w.isSkipped).length;
  const skippedCount = words.filter((w) => w.isSkipped).length;
  const unlearnedCount = words.length - learnedCount - skippedCount;
  const pct = words.length > 0 ? Math.round((learnedCount / words.length) * 100) : 0;

  md += `Đã học: ${learnedCount}/${words.length} (${pct}%)\n`;
  md += `Chưa học: ${unlearnedCount}\n`;
  md += `Bỏ qua: ${skippedCount}\n\n`;
  md += `---\n\n`;

  words.forEach((word, i) => {
    const eng = word.word || word.english || '';
    const vie = word.vietnameseMeaning || word.vietnamese || '';
    const pos = word.type || word.partOfSpeech || 'Chưa có';
    const phonetic =
      [word.ukPhonetic, word.usPhonetic].filter(Boolean).join(' · ') ||
      word.phonetic ||
      'Chưa có';
    const level = word.cefr || word.level || 'Chưa có';

    md += `## ${i + 1}. ${eng}\n\n`;
    md += `- Nghĩa tiếng Việt: ${vie}\n`;
    md += `- Loại từ: ${pos}\n`;
    md += `- Phiên âm: ${phonetic}\n`;
    md += `- Cấp độ: ${level}\n`;
    md += `- Cấp nhớ: ${getMemoryText(word.memoryLevel || 0)}\n`;
    md += `- Đã học: ${(word.memoryLevel || 0) > 0 ? 'Rồi' : 'Chưa'}\n`;
    md += `- Bỏ qua: ${word.isSkipped ? 'Có' : 'Không'}\n`;
    md += `- Lần ôn gần nhất: ${formatDate(word.lastLearnedAt || word.lastReviewedAt)}\n`;
    md += `- Lần ôn tiếp theo: ${formatDate(word.nextReviewAt)}\n`;

    if (word.example && !word.example.startsWith('Example with')) {
      md += `- Ví dụ: ${word.example}\n`;
    }
    if (word.exampleVi && !word.exampleVi.startsWith('Ví dụ với')) {
      md += `- Ví dụ (VI): ${word.exampleVi}\n`;
    }

    md += `\n---\n\n`;
  });

  return md;
}

// ─── API Endpoints ──────────────────────────────────────────

// Save a single set as .md
app.post('/api/vocabulary-sets/save-note', (req, res) => {
  try {
    const { set } = req.body;
    if (!set || !(set.title || set.name)) {
      return res.status(400).json({ success: false, message: 'Thiếu dữ liệu bộ từ vựng.' });
    }

    if (!fs.existsSync(SAVE_DIR)) {
      fs.mkdirSync(SAVE_DIR, { recursive: true });
    }

    const safeFileName = sanitizeFileName(set.title || set.name);
    const filePath = path.join(SAVE_DIR, `${safeFileName}.md`);
    const markdown = buildMarkdown(set);
    fs.writeFileSync(filePath, markdown, 'utf8');

    console.log(`✅ Saved: ${safeFileName}.md`);
    res.json({ success: true, message: `Đã lưu: ${safeFileName}.md`, filePath });
  } catch (error) {
    console.error('Save note error:', error);
    res.status(500).json({ success: false, message: 'Lỗi ghi file.', error: error.message });
  }
});

// Save all sets at once
app.post('/api/vocabulary-sets/save-all-notes', (req, res) => {
  try {
    const { sets } = req.body;
    if (!Array.isArray(sets)) {
      return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ.' });
    }

    if (!fs.existsSync(SAVE_DIR)) {
      fs.mkdirSync(SAVE_DIR, { recursive: true });
    }

    const saved = [];
    sets.forEach((set) => {
      if (!set || !(set.title || set.name)) return;
      const safeFileName = sanitizeFileName(set.title || set.name);
      const filePath = path.join(SAVE_DIR, `${safeFileName}.md`);
      const markdown = buildMarkdown(set);
      fs.writeFileSync(filePath, markdown, 'utf8');
      saved.push(safeFileName);
    });

    console.log(`✅ Saved ${saved.length} files: ${saved.join(', ')}`);
    res.json({ success: true, message: `Đã lưu ${saved.length} file.`, files: saved });
  } catch (error) {
    console.error('Save all notes error:', error);
    res.status(500).json({ success: false, message: 'Lỗi ghi file.', error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', saveDir: SAVE_DIR });
});

// ─── Start Server ───────────────────────────────────────────

const PORT = 3001;
app.listen(PORT, () => {
  // Ensure save directory exists on startup
  if (!fs.existsSync(SAVE_DIR)) {
    fs.mkdirSync(SAVE_DIR, { recursive: true });
  }
  console.log(`\n📝 Vocabulary Note Server`);
  console.log(`   URL:  http://localhost:${PORT}`);
  console.log(`   Dir:  ${SAVE_DIR}\n`);
});

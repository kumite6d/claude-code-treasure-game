import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from '../db.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'treasure_secret_key';

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(auth.slice(7), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

router.post('/signup', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: '請填寫 email 與密碼' });
  if (password.length < 6) return res.status(400).json({ error: '密碼至少需要 6 個字元' });

  try {
    const hash = await bcrypt.hash(password, 10);
    const stmt = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)');
    const result = stmt.run(email, hash);
    const token = jwt.sign({ id: result.lastInsertRowid, email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, email });
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(409).json({ error: '此 email 已被註冊' });
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

router.post('/signin', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: '請填寫 email 與密碼' });

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) return res.status(401).json({ error: 'Email 或密碼錯誤' });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'Email 或密碼錯誤' });

  const token = jwt.sign({ id: user.id, email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, email });
});

router.post('/scores', authMiddleware, (req, res) => {
  const { score, won } = req.body;
  db.prepare('INSERT INTO scores (user_id, score, won) VALUES (?, ?, ?)').run(req.user.id, score, won ? 1 : 0);
  res.json({ ok: true });
});

router.get('/scores', authMiddleware, (req, res) => {
  const rows = db.prepare(
    'SELECT score, won, played_at FROM scores WHERE user_id = ? ORDER BY played_at DESC LIMIT 5'
  ).all(req.user.id);
  res.json(rows);
});

export default router;

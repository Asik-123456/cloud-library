require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');

const app = express();
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

function validateBook(body) {
  const errors = [];
  if (!body.title || typeof body.title !== 'string' || !body.title.trim())
    errors.push('title міндетті (мәтін)');
  if (!body.author || typeof body.author !== 'string' || !body.author.trim())
    errors.push('author міндетті (мәтін)');
  if (body.year !== undefined && body.year !== null && !Number.isInteger(body.year))
    errors.push('year бүтін сан болуы тиіс');
  return errors;
}

function parseId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID дұрыс емес' });
    return null;
  }
  return id;
}

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', time: new Date().toISOString() });
});

app.get('/health/db', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ok', database: 'connected' });
  } catch (err) {
    console.error('DB health error:', err.message);
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.get('/api/books', async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM books ORDER BY id');
    res.status(200).json(result.rows);
  } catch (err) { next(err); }
});

app.get('/api/books/:id', async (req, res, next) => {
  try {
    const id = parseId(req, res); if (id === null) return;
    const result = await pool.query('SELECT * FROM books WHERE id = $1', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Кітап табылмады' });
    res.status(200).json(result.rows[0]);
  } catch (err) { next(err); }
});

app.post('/api/books', async (req, res, next) => {
  try {
    const errors = validateBook(req.body);
    if (errors.length) return res.status(400).json({ errors });
    const { title, author, year, genre } = req.body;
    const result = await pool.query(
      'INSERT INTO books (title, author, year, genre) VALUES ($1,$2,$3,$4) RETURNING *',
      [title.trim(), author.trim(), year ?? null, genre ?? null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
});

app.put('/api/books/:id', async (req, res, next) => {
  try {
    const id = parseId(req, res); if (id === null) return;
    const errors = validateBook(req.body);
    if (errors.length) return res.status(400).json({ errors });
    const { title, author, year, genre } = req.body;
    const result = await pool.query(
      'UPDATE books SET title=$1, author=$2, year=$3, genre=$4 WHERE id=$5 RETURNING *',
      [title.trim(), author.trim(), year ?? null, genre ?? null, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Кітап табылмады' });
    res.status(200).json(result.rows[0]);
  } catch (err) { next(err); }
});

app.delete('/api/books/:id', async (req, res, next) => {
  try {
    const id = parseId(req, res); if (id === null) return;
    const result = await pool.query('DELETE FROM books WHERE id=$1 RETURNING id', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Кітап табылмады' });
    res.status(200).json({ message: 'Жойылды', id });
  } catch (err) { next(err); }
});

app.use((req, res) => res.status(404).json({ error: 'Маршрут табылмады' }));

app.use((err, req, res, next) => {
  console.error('SERVER ERROR:', err.message);
  res.status(500).json({ error: 'Ішкі сервер қатесі' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
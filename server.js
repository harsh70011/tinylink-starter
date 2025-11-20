// server.js (replace the entire file with this)
require('dotenv').config(); // load .env first thing

const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const { customAlphabet } = require('nanoid');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || 'http://localhost:' + PORT;

// Create pool using DATABASE_URL and safe SSL for Neon
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || undefined,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : undefined,
  // you can add max/min here, e.g. max: 10
});

// Initialize DB (create table if missing)
const init = async () => {
  if (!process.env.DATABASE_URL) {
    console.warn('WARNING: DATABASE_URL not set. Pool will try to connect to default, which may fail.');
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS links (
      code VARCHAR(16) PRIMARY KEY,
      url TEXT NOT NULL,
      clicks INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
      last_clicked TIMESTAMP WITH TIME ZONE
    );
  `);
};

init().catch(err => {
  console.error('Failed init', err);
});

const CODE_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const nano = customAlphabet(CODE_ALPHABET, 6);

// Health
app.get('/healthz', (req, res) => {
  res.json({ ok: true, version: '1.0' });
});

// Create link
app.post('/api/links', async (req, res) => {
  try {
    const { url, code } = req.body;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'Invalid URL' });
    }
    try { new URL(url); } catch (e) { return res.status(400).json({ error: 'Invalid URL format' }); }
    let finalCode = code && String(code).trim();
    if (finalCode) {
      const ok = /^[A-Za-z0-9]{6,8}$/.test(finalCode);
      if (!ok) return res.status(400).json({ error: 'Code must match [A-Za-z0-9]{6,8}' });
    } else {
      finalCode = nano();
    }
    const r = await pool.query('SELECT code FROM links WHERE code=$1', [finalCode]);
    if (r.rowCount > 0) return res.status(409).json({ error: 'Code already exists' });
    await pool.query('INSERT INTO links(code, url) VALUES($1,$2)', [finalCode, url]);
    res.status(201).json({ code: finalCode, url, short: BASE_URL + '/' + finalCode });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// List all
app.get('/api/links', async (req, res) => {
  const r = await pool.query('SELECT code, url, clicks, last_clicked, created_at FROM links ORDER BY created_at DESC');
  res.json(r.rows);
});

// Single
app.get('/api/links/:code', async (req, res) => {
  const { code } = req.params;
  const r = await pool.query('SELECT code, url, clicks, last_clicked, created_at FROM links WHERE code=$1', [code]);
  if (r.rowCount === 0) return res.status(404).json({ error: 'Not found' });
  res.json(r.rows[0]);
});

// Delete
app.delete('/api/links/:code', async (req, res) => {
  const { code } = req.params;
  const r = await pool.query('DELETE FROM links WHERE code=$1', [code]);
  if (r.rowCount === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// Redirect
app.get('/:code', async (req, res) => {
  const { code } = req.params;
  const r = await pool.query('SELECT url FROM links WHERE code=$1', [code]);
  if (r.rowCount === 0) return res.status(404).send('Not found');
  const url = r.rows[0].url;
  await pool.query('UPDATE links SET clicks = clicks + 1, last_clicked = now() WHERE code=$1', [code]);
  return res.redirect(302, url);
});

// serve UI root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log('Server listening on', PORT);
});

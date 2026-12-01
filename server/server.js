import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { initDatabase } from './db.js';
import { apiRouter } from './api.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Ensure uploads directories exist and serve uploaded screenshots & QR codes statically
const uploadsPath = path.join(__dirname, 'uploads');
const screenshotsDir = path.join(uploadsPath, 'screenshots');
const qrDir = path.join(uploadsPath, 'qr');
if (!fs.existsSync(screenshotsDir)) fs.mkdirSync(screenshotsDir, { recursive: true });
if (!fs.existsSync(qrDir)) fs.mkdirSync(qrDir, { recursive: true });
app.use('/uploads', express.static(uploadsPath));

// Mount API routes
app.use('/api', apiRouter);

// Serve Static Frontend Assets (dist)
const distPath = path.join(__dirname, '..', 'dist');
const indexPath = path.join(distPath, 'index.html');

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));

  // Pre-load index.html into memory for instant, zero-failure SPA catch-all delivery
  const indexHtml = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : null;

  // SPA Catch-All: Support /join/:refCode, /user, /admin, /login, /register, etc.
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/uploads') && indexHtml) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(200).send(indexHtml);
    }
    next();
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      message: 'MAGIZH SHOPPING – MG MEMBERSHIP & LEVEL TRACKING BACKEND API',
      status: 'active',
      hint: 'Run "npm run build" to build frontend assets.'
    });
  });
}

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ success: false, error: err.message || 'Internal Server Error' });
});

// Start Server
async function start() {
  try {
    await initDatabase();
    app.listen(PORT, '0.0.0.0', () => {
      console.log('========================================================================');
      console.log(` MAGIZH SHOPPING – MG MEMBERSHIP & LEVEL TRACKING SYSTEM`);
      console.log(` Server running on port ${PORT}`);
      console.log(` User Portal: http://localhost:${PORT}/user`);
      console.log(` Admin Portal: http://localhost:${PORT}/admin`);
      console.log('========================================================================');
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();

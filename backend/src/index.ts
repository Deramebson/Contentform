import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { rateLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import { inputRouter } from './routes/input';
import { extractUrlRouter } from './routes/extractUrl';
import { generateDraftsRouter } from './routes/generateDrafts';
import { selectDraftRouter } from './routes/selectDraft';
import { adaptContentRouter } from './routes/adaptContent';
import { publishRouter } from './routes/publish';
import { scheduleRouter } from './routes/schedule';

const app = express();
const PORT = process.env.PORT || 3001;

// ── Security & Parsing Middleware ─────────────────────────────
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

// ── Rate Limiting ─────────────────────────────────────────────
console.log('--- Checking Rate Limiting Status ---');
console.log('NODE_ENV:', process.env.NODE_ENV);
if (process.env.NODE_ENV === 'production') {
  app.use('/api', rateLimiter);
} else {
  console.log('⚠️ Rate limiter disabled for development');
}

// ── Health Check ──────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── API Routes ────────────────────────────────────────────────
app.use('/api/input',           inputRouter);
app.use('/api/extract-url',     extractUrlRouter);
app.use('/api/generate-drafts', generateDraftsRouter);
app.use('/api/select-draft',    selectDraftRouter);
app.use('/api/adapt-content',   adaptContentRouter);
app.use('/api/publish',         publishRouter);
app.use('/api/schedule',        scheduleRouter);

// ── Global Error Handler ──────────────────────────────────────
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 Content Automation API running on http://localhost:${PORT}`);
});

export default app;

import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { config } from './config';
import { logger } from './utils/logger';
import { db } from './models/database';
import { runMigrations } from './models/migrate';
import { getRedis } from './config/redis';
import { startWorker } from './queue';
import authRoutes from './routes/auth';
import taxRoutes from './routes/tax';
import adminRoutes from './routes/admin';
import orgRoutes from './routes/orgs';
import sessionRoutes from './routes/sessions';
import twofaRoutes from './routes/twofa';
import apiKeyRoutes from './routes/api-keys';
import aiRoutes from './routes/ai';
import searchRoutes from './routes/search';
import webhookRoutes from './routes/webhooks';
import exportRoutes from './routes/export';

const app = express();

// ============================================================
// SECURITY MIDDLEWARE
// ============================================================
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https://images.unsplash.com'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", 'data:'],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
}));

app.use(cors({
  origin: config.env === 'production'
    ? config.cors.origin.split(',').map(s => s.trim())
    : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:4173', 'http://127.0.0.1:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
}));

import rateLimit from 'express-rate-limit';
const globalLimiter = rateLimit({
  windowMs: config.rateLimit.global.windowMs,
  max: config.rateLimit.global.max,
  message: { error: 'Too many requests' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(globalLimiter);

app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
  if (err instanceof SyntaxError && 'body' in err && (err as any).status === 400) {
    res.status(400).json({ error: 'Invalid JSON in request body' });
    return;
  }
  next(err);
});

const authLimiter = rateLimit({
  windowMs: config.rateLimit.auth.windowMs,
  max: config.rateLimit.auth.max,
  message: { error: 'Too many authentication attempts' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

app.use((req: Request, _res: Response, next: NextFunction) => {
  logger.info({ method: req.method, path: req.path, ip: req.ip }, 'request');
  next();
});

// ============================================================
// ROUTES
// ============================================================
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/tax', taxRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/orgs', orgRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/2fa', twofaRoutes);
app.use('/api/api-keys', apiKeyRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/search', searchRoutes);

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    db: config.db.provider,
    redis: config.redis.url ? 'configured' : 'none',
  });
});

// ──────────────────────────────────────────────
// PRODUCTION: Serve React frontend + proxy /engine
// ──────────────────────────────────────────────
if (config.env === 'production') {
  const clientDist = path.resolve(__dirname, '../../client/dist');
  app.use(express.static(clientDist));

  const engineUrl = process.env.ENGINE_URL || 'http://localhost:8080';
  app.use('/engine', createProxyMiddleware({
    target: engineUrl,
    changeOrigin: true,
    pathRewrite: { '^/engine': '' },
  }));

  // SPA fallback — serve index.html for all non-API routes
  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Route not found' });
  });
}

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  logger.error(err, 'Unhandled error');
  res.status(500).json({
    error: config.env === 'production' ? 'Internal server error' : err.message,
  });
});

// ============================================================
// START
// ============================================================
async function start(): Promise<void> {
  try {
    await db.connect();
    await runMigrations();

    if (config.redis.url) {
      await getRedis().connect().catch(() => logger.warn('Redis unavailable, running without queue'));
      startWorker();
    }

    const server = app.listen(config.port, () => {
      logger.info({ port: config.port, env: config.env, db: config.db.provider }, 'Server started');
    });

    process.on('SIGTERM', async () => {
      logger.info('SIGTERM received, shutting down...');
      server.close(() => process.exit(0));
      await db.close();
    });

    process.on('SIGINT', async () => {
      logger.info('SIGINT received, shutting down...');
      server.close(() => process.exit(0));
      await db.close();
    });
  } catch (err) {
    logger.error(err, 'Failed to start server');
    process.exit(1);
  }
}

start();

export default app;

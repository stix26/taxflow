import 'dotenv/config';

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3001', 10),
  jwt: {
    secret: process.env.JWT_SECRET || '',
    accessExpiry: '24h',
    refreshExpiry: '30d',
  },
  db: {
    provider: process.env.DB_PROVIDER || 'sqlite',
    sqlitePath: process.env.DATABASE_PATH || './data/taxflow.db',
    postgresUrl: process.env.DATABASE_URL || '',
    poolMin: parseInt(process.env.DB_POOL_MIN || '2', 10),
    poolMax: parseInt(process.env.DB_POOL_MAX || '20', 10),
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  encryption: {
    key: process.env.ENCRYPTION_KEY || '',
  },
  cors: {
    origin: process.env.CORS_ORIGIN || '',
  },
  rateLimit: {
    global: { windowMs: 15 * 60 * 1000, max: 200 },
    auth: { windowMs: 15 * 60 * 1000, max: 20 },
    api: { windowMs: 60 * 1000, max: 60 },
    upload: { windowMs: 15 * 60 * 1000, max: 30 },
  },
};

import DatabaseConstructor from 'better-sqlite3';
import pg from 'pg';
import path from 'path';
import fs from 'fs';
import { config } from '../config';

export class Database {
  private sqlite: DatabaseConstructor.Database | null = null;
  private pg: pg.Pool | null = null;

  async connect(): Promise<void> {
    if (config.db.provider === 'sqlite') {
      const dbPath = config.db.sqlitePath;
      if (!dbPath) {
        throw new Error('SQLite path not configured. Set DATABASE_PATH in your .env file.');
      }
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      this.sqlite = new DatabaseConstructor(dbPath);
      this.sqlite!.pragma('journal_mode = WAL');
      this.sqlite!.pragma('foreign_keys = ON');
    } else if (config.db.provider === 'postgres') {
      if (!config.db.postgresUrl) {
        throw new Error(
          'PostgreSQL provider selected but DATABASE_URL is not set. '
          + 'Provide a valid PostgreSQL connection string in the DATABASE_URL environment variable.'
        );
      }
      this.pg = new pg.Pool({
        connectionString: config.db.postgresUrl,
        min: config.db.poolMin,
        max: config.db.poolMax,
      });
      await this.pg.connect();
    } else {
      throw new Error(`Unsupported database provider: ${config.db.provider}. Use 'sqlite' or 'postgres'.`);
    }
  }

  async query(text: string, params?: any[]): Promise<any[]> {
    if (this.sqlite) {
      const stmt = this.sqlite.prepare(text);
      if (params && params.length > 0) {
        return stmt.all(...params);
      }
      return stmt.all();
    }
    if (this.pg) {
      const result = await this.pg.query(text, params);
      return result.rows;
    }
    throw new Error('Database not connected. Call connect() first.');
  }

  async get(text: string, params?: any[]): Promise<any> {
    if (this.sqlite) {
      const stmt = this.sqlite.prepare(text);
      if (params && params.length > 0) {
        return stmt.get(...params) || null;
      }
      return stmt.get() || null;
    }
    if (this.pg) {
      const result = await this.pg.query(text, params);
      return result.rows[0] || null;
    }
    throw new Error('Database not connected. Call connect() first.');
  }

  async run(text: string, params?: any[]): Promise<{ changes: number; lastID?: number }> {
    if (this.sqlite) {
      const stmt = this.sqlite.prepare(text);
      let info: DatabaseConstructor.RunResult;
      if (params && params.length > 0) {
        info = stmt.run(...params);
      } else {
        info = stmt.run();
      }
      return {
        changes: info.changes,
        lastID: info.lastInsertRowid as number | undefined,
      };
    }
    if (this.pg) {
      const result = await this.pg.query(text, params);
      return {
        changes: result.rowCount ?? 0,
      };
    }
    throw new Error('Database not connected. Call connect() first.');
  }

  async exec(text: string): Promise<void> {
    if (this.sqlite) {
      this.sqlite.exec(text);
      return;
    }
    if (this.pg) {
      await this.pg.query(text);
      return;
    }
    throw new Error('Database not connected. Call connect() first.');
  }

  async transaction<T>(fn: () => Promise<T>): Promise<T> {
    if (this.sqlite) {
      this.sqlite.exec('BEGIN');
      try {
        const result = await fn();
        this.sqlite.exec('COMMIT');
        return result;
      } catch (err) {
        this.sqlite.exec('ROLLBACK');
        throw err;
      }
    }
    if (this.pg) {
      const client = await this.pg.connect();
      try {
        await client.query('BEGIN');
        const result = await fn();
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }
    throw new Error('Database not connected. Call connect() first.');
  }

  async close(): Promise<void> {
    if (this.sqlite) {
      this.sqlite.close();
      this.sqlite = null;
    }
    if (this.pg) {
      await this.pg.end();
      this.pg = null;
    }
  }
}

export const db = new Database();

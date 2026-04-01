import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname } from "path";

export interface KVStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  delete(key: string): void;
}

/**
 * Minimal SQLite db shape needed by the KV store.
 * Compatible with better-sqlite3's Database.
 */
interface SqliteKVDb {
  prepare(sql: string): {
    get(...params: unknown[]): { value: string } | undefined;
    run(...params: unknown[]): unknown;
  };
}

/**
 * KV store backed by a SQLite table with `key TEXT PRIMARY KEY, value TEXT`.
 * The table must already exist.
 */
export function createSqliteKVStore(
  db: SqliteKVDb,
  table = "kv",
): KVStore {
  return {
    get(key: string): string | null {
      const row = db.prepare(`SELECT value FROM ${table} WHERE key = ?`).get(key);
      return row?.value ?? null;
    },
    set(key: string, value: string): void {
      db.prepare(`INSERT OR REPLACE INTO ${table} (key, value) VALUES (?, ?)`).run(key, value);
    },
    delete(key: string): void {
      db.prepare(`DELETE FROM ${table} WHERE key = ?`).run(key);
    },
  };
}

/**
 * KV store backed by a single JSON file `{ [key]: value }`.
 * Reads the entire file on each `get`, writes on each `set`/`delete`.
 */
export function createJsonFileKVStore(filePath: string): KVStore {
  function read(): Record<string, string> {
    try {
      return JSON.parse(readFileSync(filePath, "utf-8"));
    } catch {
      return {};
    }
  }

  function write(data: Record<string, string>): void {
    const dir = dirname(filePath);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  }

  return {
    get(key: string): string | null {
      return read()[key] ?? null;
    },
    set(key: string, value: string): void {
      const data = read();
      data[key] = value;
      write(data);
    },
    delete(key: string): void {
      const data = read();
      delete data[key];
      write(data);
    },
  };
}

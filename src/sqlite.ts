import fs from "fs";
import path from "path";

export interface SqlitePragmaDb {
  pragma(statement: string): unknown;
}

export interface SqliteBackupDb {
  backup(destPath: string): Promise<unknown>;
}

export interface InitSqliteOptions {
  wal?: boolean;
  foreignKeys?: boolean;
  busyTimeout?: number;
}

/**
 * Apply standard pragmas (WAL, foreign keys, busy timeout) to a better-sqlite3 Database.
 */
export function initSqlitePragmas(
  db: SqlitePragmaDb,
  options: InitSqliteOptions = {},
): void {
  const { wal = true, foreignKeys = true, busyTimeout = 5000 } = options;
  if (wal) db.pragma("journal_mode = WAL");
  if (foreignKeys) db.pragma("foreign_keys = ON");
  if (busyTimeout > 0) db.pragma(`busy_timeout = ${busyTimeout}`);
}

export interface BackupSqliteOptions {
  prefix?: string;
  maxBackups?: number;
}

/**
 * Create a timestamped SQLite backup using the better-sqlite3 backup() API.
 * Returns the backup file path, or null if backup failed.
 */
export async function backupSqliteDb(
  db: SqliteBackupDb,
  backupDir: string,
  options: BackupSqliteOptions = {},
): Promise<string | null> {
  const { prefix = "backup", maxBackups = 7 } = options;

  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const ts = new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-");
  const backupPath = path.join(backupDir, `${prefix}-${ts}.db`);

  await db.backup(backupPath);
  pruneOldBackups(backupDir, prefix, maxBackups);
  return backupPath;
}

/**
 * Remove old backup files, keeping the most recent `keep` files.
 */
export function pruneOldBackups(
  dir: string,
  prefix: string,
  keep: number,
): string[] {
  if (!fs.existsSync(dir)) return [];

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.startsWith(`${prefix}-`) && f.endsWith(".db"))
    .sort()
    .reverse();

  const removed: string[] = [];
  for (const file of files.slice(keep)) {
    const filePath = path.join(dir, file);
    fs.unlinkSync(filePath);
    removed.push(file);
  }
  return removed;
}

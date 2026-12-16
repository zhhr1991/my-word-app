import type { SQLiteDatabase } from 'expo-sqlite';

export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS words (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      term TEXT NOT NULL,
      normalized TEXT NOT NULL UNIQUE,
      definition TEXT,
      translation TEXT,
      example TEXT,
      createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_words_term ON words(term COLLATE NOCASE);
  `);
}

export async function saveWord(db: SQLiteDatabase, rawTerm: string) {
  const term = rawTerm.trim().replace(/\s+/g, ' ');
  if (!term || term.length > 80) return { saved: false, reason: 'invalid' as const };
  const normalized = term.toLocaleLowerCase('en-US');
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM words WHERE normalized = ?', normalized
  );
  if (existing) return { saved: false, reason: 'duplicate' as const, id: existing.id };
  const result = await db.runAsync(
    'INSERT INTO words (term, normalized) VALUES (?, ?)', term, normalized
  );
  return { saved: true, reason: 'saved' as const, id: result.lastInsertRowId };
}

export async function updateWord(
  db: SQLiteDatabase,
  id: number,
  fields: { definition: string; translation: string; example: string }
) {
  await db.runAsync(
    `UPDATE words SET definition = ?, translation = ?, example = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`,
    fields.definition.trim() || null,
    fields.translation.trim() || null,
    fields.example.trim() || null,
    id
  );
}

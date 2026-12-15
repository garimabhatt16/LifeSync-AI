import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const directory = resolve(process.cwd(), 'storage');
mkdirSync(directory, { recursive: true });
const db = new DatabaseSync(resolve(directory, 'lifesync.sqlite'));
db.exec(`CREATE TABLE IF NOT EXISTS records (
 namespace TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL,
 PRIMARY KEY (namespace, id)
)`);
export function saveRecord(namespace: string, id: string, value: unknown) {
 db.prepare(`INSERT INTO records (namespace, id, payload) VALUES (?, ?, ?)
 ON CONFLICT(namespace, id) DO UPDATE SET payload = excluded.payload`).run(namespace, id, JSON.stringify(value));
}
export function readRecords<T>(namespace: string): T[] {
 return db.prepare('SELECT payload FROM records WHERE namespace = ? ORDER BY rowid').all(namespace).map(row => JSON.parse(String(row.payload)) as T);
}
export function deleteRecords(namespace: string) {
 db.prepare('DELETE FROM records WHERE namespace = ?').run(namespace);
}

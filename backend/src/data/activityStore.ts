import { randomUUID } from 'node:crypto';
import { readRecords, saveRecord } from './database.js';
import { getAuthorizedSources } from './conversations.js';
import type { AgentActivity } from '../agent/lifeSyncAgent.js';

export interface HistoryEntry {
  id: string;
  prompt: string;
  answer: string;
  startedAt: string;
  status: 'completed' | 'failed' | 'cancelled';
  activity: AgentActivity[];
  totalLatencyMs: number;
  usage?: { inputTokens?: number; outputTokens?: number; totalTokens?: number };
  sourceIds: string[];
  deleted?: boolean;
}
export function startHistory(prompt: string): HistoryEntry {
  return { id: randomUUID(), prompt, answer: '', startedAt: new Date().toISOString(), status: 'failed', activity: [], totalLatencyMs: 0, sourceIds: getAuthorizedSources().map(s => s.id) };
}
export function finishHistory(entry: HistoryEntry) {
  entry.totalLatencyMs = Date.now() - Date.parse(entry.startedAt);
  saveRecord('agentHistory', entry.id, entry);
}
export function getHistory() {
  const allowed = new Set(getAuthorizedSources().map(s => s.id));
  return readRecords<HistoryEntry>('agentHistory').filter(e => !e.deleted).reverse().map(e => {
    const restricted = e.sourceIds.some(id => !allowed.has(id));
    return { ...e, restricted, prompt: restricted ? '[Hidden because source permissions changed]' : e.prompt, answer: restricted ? '' : e.answer };
  });
}

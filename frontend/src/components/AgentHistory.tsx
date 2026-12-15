import { useEffect, useState } from 'react';
import api from '../services/api';
import type { AgentActivity } from '../services/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
interface Entry {
 id: string; prompt: string; answer: string; startedAt: string;
 status: 'completed' | 'failed' | 'cancelled'; activity: AgentActivity[];
 totalLatencyMs: number; restricted: boolean;
 usage?: { inputTokens?: number; outputTokens?: number; totalTokens?: number };
}
export default function AgentHistory() {
 const [history, setHistory] = useState<Entry[]>([]);
 const [error, setError] = useState('');
 const [busy, setBusy] = useState(true);
 const [revision, setRevision] = useState(0);
 useEffect(() => {
  let active = true;
  setBusy(true); setError(''); setHistory([]);
  api.get<{success: boolean; history: Entry[]}>('/api/agent/history').then(({data}) => {
   if (!data.success) throw new Error('History unavailable');
   if (active) setHistory(data.history);
  }).catch(() => { if (active) setError('Unable to load history. Check backend connection.'); }).finally(() => { if (active) setBusy(false); });
  return () => { active = false; };
 }, [revision]);
 async function clearHistory() {
  if (!window.confirm('Delete all saved agent history? Tasks and permissions will not be deleted.')) return;
  setBusy(true);
  try { await api.delete('/api/agent/history'); setHistory([]); setRevision(n => n + 1); }
  catch { setError('Unable to delete history.'); setBusy(false); }
 }
 return <section className="panel">
  <h3>Saved execution history</h3>
  <p>Stored locally in SQLite · {history.length} executions</p>
  <button className="primary-button" disabled={busy} onClick={() => setRevision(n => n + 1)}>Refresh history</button>{' '}
  <button className="primary-button" disabled={busy || !history.length} onClick={() => void clearHistory()}>Clear history</button>
  {busy && <p>Loading history...</p>}
  {error && <p role="alert">{error}</p>}
  {!busy && !error && !history.length && <p>Run the agent to create your first history entry.</p>}
  <div className="task-list">{history.map(entry => <details className="task-item" key={entry.id}>
   <summary><strong>{entry.status.toUpperCase()}</strong> · {new Date(entry.startedAt).toLocaleString('en-IN', {timeZone:'Asia/Kolkata'})} · {(entry.totalLatencyMs / 1000).toFixed(2)} s</summary>
   <p>{entry.prompt}</p>
   <p>{entry.activity.length} steps · Tokens: {entry.usage?.totalTokens ?? 'Unavailable'}</p>
   {entry.activity.map(a => <p key={a.step}>Step {a.step}: {a.tools.join(', ') || 'Model response'} · {a.latencyMs} ms</p>)}
   {entry.restricted ? <p>Response hidden because source permissions changed.</p> : <div className="markdown-content"><ReactMarkdown remarkPlugins={[remarkGfm]}>{entry.answer}</ReactMarkdown></div>}
  </details>)}</div>
 </section>;
}

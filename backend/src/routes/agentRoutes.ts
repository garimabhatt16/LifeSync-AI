import { Router } from 'express';
import { z } from 'zod';
import { runLifeSyncAgent } from '../agent/lifeSyncAgent.js';
import { startHistory, finishHistory, getHistory } from '../data/activityStore.js';
import { deleteRecords } from '../data/database.js';
const router = Router();
const requestSchema = z.object({ prompt: z.string().trim().min(1).max(3000) });
router.get('/history', (_req, res) => {
  res.json({ success: true, history: getHistory() });
});
router.delete('/history', (_req, res) => {
  deleteRecords('agentHistory');
  res.json({ success: true });
});
router.post('/run', async (req, res) => {
  const validation = requestSchema.safeParse(req.body);
  if (!validation.success) return res.status(400).json({ success: false, message: 'Please provide a valid instruction.' });
  const entry = startHistory(validation.data.prompt);
  try {
    const result = await runLifeSyncAgent(validation.data.prompt, {
      onText: text => { entry.answer += text; },
      onActivity: activity => { entry.activity.push(activity); },
    });
    Object.assign(entry, { answer: result.answer, activity: result.activity, usage: result.usage, status: 'completed' });
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error('Agent execution error:', error);
    return res.status(500).json({ success: false, message: 'Agent execution failed. Please try again.' });
  } finally {
    try { finishHistory(entry); } catch (error) { console.error('History save failed:', error); }
  }
});
router.post('/stream', async (req, res) => {
  const validation = requestSchema.safeParse(req.body);
  if (!validation.success) return res.status(400).json({ success: false, message: 'Please provide a valid instruction.' });
  const entry = startHistory(validation.data.prompt);
  const controller = new AbortController();
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
  function sendEvent(type: string, data: unknown) {
    if (!res.writableEnded && !res.destroyed && !controller.signal.aborted) res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
  }
  const heartbeat = setInterval(() => {
    if (!res.writableEnded && !res.destroyed) res.write(': heartbeat\n\n');
  }, 15000);
  res.on('close', () => {
    clearInterval(heartbeat);
    if (!res.writableEnded) controller.abort();
  });
  try {
    sendEvent('started', { message: 'Agent execution started.' });
    const result = await runLifeSyncAgent(validation.data.prompt, {
      abortSignal: controller.signal,
      onText: text => { entry.answer += text; sendEvent('text', text); },
      onActivity: activity => { entry.activity.push(activity); sendEvent('activity', activity); },
    });
    Object.assign(entry, { answer: result.answer, activity: result.activity, usage: result.usage, status: 'completed' });
    sendEvent('completed', { success: true, ...result });
  } catch (error) {
    entry.status = controller.signal.aborted ? 'cancelled' : 'failed';
    if (!controller.signal.aborted) {
      console.error('Streaming agent error:', error);
      sendEvent('error', { message: 'Agent execution failed. Please try again.' });
    }
  } finally {
    clearInterval(heartbeat);
    try { finishHistory(entry); } catch (error) { console.error('History save failed:', error); }
    if (!res.writableEnded && !res.destroyed) res.end();
  }
});
export default router;

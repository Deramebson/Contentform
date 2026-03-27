import { supabase } from '../lib/supabase';

interface LogEntry {
  job_id?: string | null;
  step: string;
  status?: 'started' | 'success' | 'error' | 'retry';
  message?: string;
  metadata?: Record<string, unknown>;
}

async function write(entry: LogEntry & { status: 'started' | 'success' | 'error' | 'retry' }) {
  try {
    await supabase.from('logs').insert({
      job_id: entry.job_id ?? null,
      step: entry.step,
      status: entry.status,
      message: entry.message ?? null,
      metadata: entry.metadata ?? null,
    });
  } catch (e) {
    // Never let logging crash the app
    console.error('[Logger] Failed to write log:', e);
  }
}

export const logger = {
  started: (entry: LogEntry) => write({ ...entry, status: 'started' }),
  success: (entry: LogEntry) => write({ ...entry, status: 'success' }),
  error:   (entry: LogEntry) => write({ ...entry, status: 'error' }),
  retry:   (entry: LogEntry) => write({ ...entry, status: 'retry' }),
};

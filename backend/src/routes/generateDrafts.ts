import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { supabase } from '../lib/supabase';
import { logger } from '../services/logger';
import axios from 'axios';

const router = Router();
const MAX_CONCURRENT_JOBS = Number(process.env.MAX_CONCURRENT_JOBS) || 50;

const schema = z.object({ jobId: z.string().uuid() });

router.post('/', validate(schema), async (req, res, next) => {
  const { jobId } = req.body as z.infer<typeof schema>;
  try {
    // Fetch job
    const { data: job, error: jobErr } = await supabase
      .from('content_jobs')
      .select('*')
      .eq('id', jobId)
      .single();
    if (jobErr || !job) throw Object.assign(new Error('Job not found'), { status: 404 });
    if (!['pending'].includes(job.status)) {
      return res.status(409).json({ error: `Job is in state '${job.status}', cannot generate drafts now.` });
    }

    // Concurrency guard
    const { count } = await supabase
      .from('content_jobs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'generating_drafts');
    
    console.log(`[Concurrency Check] Active jobs: ${count}, Max: ${MAX_CONCURRENT_JOBS}`);

    if ((count ?? 0) >= MAX_CONCURRENT_JOBS) {
      console.log('⚠️ CONCURRENCY LIMIT HIT!');
      return res.status(429).json({ error: 'CONCURRENCY_LIMIT: System is busy. Please try again shortly.' });
    }

    await supabase.from('content_jobs').update({ status: 'generating_drafts' }).eq('id', jobId);
    await logger.started({ job_id: jobId, step: 'generate_drafts' });

    // Trigger n8n Content Pipeline
    const webhookUrl = process.env.N8N_CONTENT_PIPELINE_WEBHOOK;
    if (!webhookUrl) throw new Error('N8N_CONTENT_PIPELINE_WEBHOOK not configured');

    await axios.post(webhookUrl, {
      jobId,
      inputType: job.input_type,
      inputText: job.input_text
    }, {
      headers: { 'x-webhook-secret': process.env.N8N_WEBHOOK_SECRET },
      timeout: 300_000,
    });

    // Note: The n8n workflow updates the Supabase status to 'drafts_ready' 
    // and inserts the drafts. We'll return the expected next state.
    res.json({ jobId, status: 'drafts_ready' });
  } catch (err) {
    await supabase.from('content_jobs').update({ status: 'failed', error_message: (err as Error).message }).eq('id', jobId);
    await logger.error({ job_id: jobId, step: 'generate_drafts', message: (err as Error).message });
    next(err);
  }
});

// ── GET Drafts for a Job ──────────────────────────────────────
router.get('/:jobId', async (req, res, next) => {
  const { jobId } = req.params;

  try {
    const { data: drafts, error } = await supabase
      .from('drafts')
      .select('*')
      .eq('job_id', jobId);

    if (error) throw error;
    res.json({ drafts });
  } catch (err) {
    next(err);
  }
});

export { router as generateDraftsRouter };

import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { supabase } from '../lib/supabase';
import { logger } from '../services/logger';
import axios from 'axios';

const router = Router();

const schema = z.object({ jobId: z.string().uuid() });

router.post('/', validate(schema), async (req, res, next) => {
  const { jobId } = req.body as z.infer<typeof schema>;
  try {
    // Verify state
    const { data: job } = await supabase
      .from('content_jobs')
      .select('status')
      .eq('id', jobId)
      .single();
    if (job?.status !== 'draft_selected') {
      return res.status(409).json({ error: `Job must be in 'draft_selected' state, currently: ${job?.status}` });
    }

    // Fetch the selected draft
    const { data: selection } = await supabase
      .from('selected_draft')
      .select('draft_id, drafts(*)')
      .eq('job_id', jobId)
      .single();

    if (!selection?.draft_id) throw Object.assign(new Error('Selected draft data not found'), { status: 404 });

    await supabase.from('content_jobs').update({ status: 'adapting' }).eq('id', jobId);
    await logger.started({ job_id: jobId, step: 'adapt_content' });

    // Trigger n8n Adaptation Pipeline
    const webhookUrl = process.env.N8N_ADAPTATION_PIPELINE_WEBHOOK;
    if (!webhookUrl) throw new Error('N8N_ADAPTATION_PIPELINE_WEBHOOK not configured');

    await axios.post(webhookUrl, {
      jobId,
      draftId: selection.draft_id
    }, {
      headers: { 'x-webhook-secret': process.env.N8N_WEBHOOK_SECRET },
      timeout: 300_000,
    });

    // Note: The n8n workflow updates the status to 'ready_to_publish' and inserts adaptations.
    res.json({ jobId, status: 'ready_to_publish' });
  } catch (err) {
    await supabase.from('content_jobs').update({ status: 'failed', error_message: (err as Error).message }).eq('id', jobId);
    await logger.error({ job_id: jobId, step: 'adapt_content', message: (err as Error).message });
    next(err);
  }
});

// ── GET Adaptations for a Job ─────────────────────────────────
router.get('/:jobId', async (req, res, next) => {
  const { jobId } = req.params;

  try {
    const { data: adaptations, error } = await supabase
      .from('platform_content')
      .select('*')
      .eq('job_id', jobId);

    if (error) throw error;

    // Transform from array of rows to the expected object format
    const formatted = adaptations.reduce((acc: any, curr) => {
      acc[curr.platform] = curr.content_json;
      return acc;
    }, {});

    res.json({ adaptations: formatted });
  } catch (err) {
    next(err);
  }
});

export { router as adaptContentRouter };

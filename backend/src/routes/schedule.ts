import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { supabase } from '../lib/supabase';
import { logger } from '../services/logger';
import axios from 'axios';

const router = Router();

const schema = z.object({
  jobId:       z.string().uuid(),
  platforms:   z.array(z.enum(['linkedin', 'x', 'email'])).min(1),
  scheduledAt: z.string().datetime(), // ISO 8601
  overrides:   z.record(z.string(), z.unknown()).optional(),
});

router.post('/', validate(schema), async (req, res, next) => {
  const { jobId, platforms, scheduledAt, overrides } = req.body as z.infer<typeof schema>;
  try {
    // Must be future time
    if (new Date(scheduledAt) <= new Date()) {
      return res.status(400).json({ error: 'scheduledAt must be a future date/time' });
    }

    const { data: job } = await supabase
      .from('content_jobs')
      .select('status')
      .eq('id', jobId)
      .single();
    if (job?.status !== 'ready_to_publish') {
      return res.status(409).json({ error: `Job must be 'ready_to_publish', currently: ${job?.status}` });
    }

    // Apply edits if supplied
    if (overrides) {
      for (const [platform, content] of Object.entries(overrides)) {
        await supabase
          .from('platform_content')
          .update({ content_json: content, edited_at: new Date().toISOString() })
          .eq('job_id', jobId)
          .eq('platform', platform);
      }
    }

    // Insert schedule entries
    const scheduleRows = platforms.map((p) => ({
      job_id: jobId,
      platform: p,
      scheduled_at: scheduledAt,
      status: 'pending',
    }));
    const { error: schErr } = await supabase.from('schedules').insert(scheduleRows);
    if (schErr) throw new Error(schErr.message);

    await supabase.from('content_jobs').update({ status: 'scheduled' }).eq('id', jobId);

    // Notify n8n (n8n's Schedule trigger will pick it up, or use webhook + wait node)
    const webhookUrl = process.env.N8N_PUBLISHING_PIPELINE_WEBHOOK;
    if (webhookUrl) {
      await axios.post(webhookUrl, { jobId, platforms, mode: 'scheduled', scheduledAt }, {
        headers: { 'x-webhook-secret': process.env.N8N_WEBHOOK_SECRET },
        timeout: 10_000,
      }).catch(() => {}); // silently fail if n8n is down; scheduler will self-heal
    }

    await logger.success({ job_id: jobId, step: 'schedule', message: `Scheduled for ${scheduledAt}` });

    res.json({ jobId, status: 'scheduled', scheduledAt, platforms });
  } catch (err) {
    await logger.error({ job_id: jobId, step: 'schedule', message: (err as Error).message });
    next(err);
  }
});

export { router as scheduleRouter };

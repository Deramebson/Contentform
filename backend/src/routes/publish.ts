import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { supabase } from '../lib/supabase';
import { logger } from '../services/logger';
import axios from 'axios';

const router = Router();

const schema = z.object({
  jobId:     z.string().uuid(),
  platforms: z.array(z.enum(['linkedin', 'x', 'email'])).min(1),
  // Optional: allow user edits before publishing
  overrides: z.record(z.string(), z.unknown()).optional(),
});

router.post('/', validate(schema), async (req, res, next) => {
  const { jobId, platforms, overrides } = req.body as z.infer<typeof schema>;
  try {
    const { data: job } = await supabase
      .from('content_jobs')
      .select('status')
      .eq('id', jobId)
      .single();
    if (job?.status !== 'ready_to_publish') {
      return res.status(409).json({ error: `Job must be 'ready_to_publish', currently: ${job?.status}` });
    }

    await logger.started({ job_id: jobId, step: 'publish', message: `Platforms: ${platforms.join(', ')}` });

    // Apply any user edits / overrides
    if (overrides) {
      for (const [platform, content] of Object.entries(overrides)) {
        await supabase
          .from('platform_content')
          .update({ content_json: content, edited_at: new Date().toISOString() })
          .eq('job_id', jobId)
          .eq('platform', platform);
      }
    }

    // Trigger n8n Publishing Workflow
    const webhookUrl = process.env.N8N_PUBLISHING_PIPELINE_WEBHOOK;
    if (webhookUrl) {
      await axios.post(webhookUrl, { jobId, platforms, mode: 'immediate' }, {
        headers: { 'x-webhook-secret': process.env.N8N_WEBHOOK_SECRET },
        timeout: 30_000,
      });
    }

    await supabase.from('content_jobs').update({ status: 'published' }).eq('id', jobId);
    await logger.success({ job_id: jobId, step: 'publish', message: 'Published via n8n' });

    res.json({ jobId, status: 'published', platforms });
  } catch (err) {
    await logger.error({ job_id: jobId, step: 'publish', message: (err as Error).message });
    next(err);
  }
});

export { router as publishRouter };

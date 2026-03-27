import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { supabase } from '../lib/supabase';
import { validateUrl, scrapeUrl } from '../services/scraper';
import { summarizeContent } from '../services/aiService';
import { logger } from '../services/logger';

const router = Router();

const schema = z.object({
  jobId: z.string().uuid(),
  url:   z.string().url(),
});

router.post('/', validate(schema), async (req, res, next) => {
  const { jobId, url } = req.body as z.infer<typeof schema>;
  try {
    // Security validation
    const urlCheck = validateUrl(url);
    if (!urlCheck.valid) {
      return res.status(400).json({ error: urlCheck.error });
    }

    await supabase.from('content_jobs').update({ status: 'extracting_url' }).eq('id', jobId);
    await logger.started({ job_id: jobId, step: 'extract_url', message: url });

    // Scrape and sanitize
    const rawText = await scrapeUrl(url);
    if (!rawText || rawText.length < 100) {
      throw Object.assign(new Error('Unable to extract meaningful content from this URL'), { status: 422 });
    }

    // AI summarization
    const summary = await summarizeContent(jobId, rawText);

    // Store summary in job
    await supabase
      .from('content_jobs')
      .update({ extracted_summary: summary, status: 'pending' })
      .eq('id', jobId);

    await logger.success({ job_id: jobId, step: 'extract_url', message: 'Extracted and summarized' });

    res.json({ jobId, summary, charCount: rawText.length });
  } catch (err) {
    await supabase.from('content_jobs').update({ status: 'failed', error_message: (err as Error).message }).eq('id', jobId);
    await logger.error({ job_id: jobId, step: 'extract_url', message: (err as Error).message });
    next(err);
  }
});

export { router as extractUrlRouter };

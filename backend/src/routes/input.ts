import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { supabase } from '../lib/supabase';
import { logger } from '../services/logger';

const router = Router();

const inputSchema = z.object({
  inputType: z.enum(['idea', 'url']),
  inputText: z.string().min(3).max(2000),
  userId: z.string().uuid().optional(),
});

router.post('/', validate(inputSchema), async (req, res, next) => {
  try {
    const { inputType, inputText, userId } = req.body as z.infer<typeof inputSchema>;

    // Create a new content job
    const { data: job, error } = await supabase
      .from('content_jobs')
      .insert({
        user_id: userId || null,
        input_type: inputType,
        input_text: inputText,
        status: 'pending',
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    await logger.started({ job_id: job.id, step: 'create_job', message: `Input type: ${inputType}` });

    res.status(201).json({
      jobId: job.id,
      status: job.status,
      inputType,
      message: 'Job created. Call /api/generate-drafts to proceed.',
    });
  } catch (err) {
    next(err);
  }
});

export { router as inputRouter };

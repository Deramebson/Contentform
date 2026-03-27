import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { supabase } from '../lib/supabase';
import { logger } from '../services/logger';

const router = Router();

const schema = z.object({
  jobId:   z.string().uuid(),
  draftId: z.string().uuid(),
});

router.post('/', validate(schema), async (req, res, next) => {
  const { jobId, draftId } = req.body as z.infer<typeof schema>;
  try {
    // Verify draft belongs to this job
    const { data: draft, error: draftErr } = await supabase
      .from('drafts')
      .select('id, job_id, angle, title')
      .eq('id', draftId)
      .eq('job_id', jobId)
      .single();
    if (draftErr || !draft) {
      return res.status(404).json({ error: 'Draft not found or does not belong to this job' });
    }

    // Verify job is in correct state
    const { data: job } = await supabase
      .from('content_jobs')
      .select('status')
      .eq('id', jobId)
      .single();
    if (job?.status !== 'drafts_ready') {
      return res.status(409).json({ error: `Job must be in 'drafts_ready' state, currently: ${job?.status}` });
    }

    // Upsert selected draft (only one allowed per job)
    const { error: selErr } = await supabase
      .from('selected_draft')
      .upsert({ job_id: jobId, draft_id: draftId }, { onConflict: 'job_id' });
    if (selErr) throw new Error(selErr.message);

    await supabase.from('content_jobs').update({ status: 'draft_selected' }).eq('id', jobId);
    await logger.success({
      job_id: jobId,
      step: 'select_draft',
      message: `Selected draft: ${draft.title} (${draft.angle})`,
    });

    res.json({ jobId, draftId, angle: draft.angle, message: 'Draft selected. Call /api/adapt-content to continue.' });
  } catch (err) {
    next(err);
  }
});

export { router as selectDraftRouter };

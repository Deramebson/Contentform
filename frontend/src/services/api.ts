import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export interface Job {
  jobId: string;
  status: string;
  inputType: string;
}

export interface Draft {
  id: string;
  job_id: string;
  angle: 'tactical' | 'opinion' | 'data_driven' | 'thought-leadership';
  title: string;
  meta_description: string;
  body: string;
  keywords: { primary: string; short_tail: string[]; long_tail: string[] };
  seo_score: number;
  word_count: number;
}

export interface PlatformContent {
  linkedin: { post: string; image_suggestion: string };
  x: { tweet: string; thread?: string[] };
  email: { subject: string; preview_text: string; body: string };
}

// ── Step 1: Create job ─────────────────────────────────────────
export const createJob = async (
  inputType: 'idea' | 'url',
  inputText: string
): Promise<Job> => {
  const { data } = await api.post<Job>('/input', { inputType, inputText });
  return data;
};

// ── Step 1b: Extract URL (if URL input) ───────────────────────
export const extractUrl = async (
  jobId: string,
  url: string
): Promise<{ summary: string }> => {
  const { data } = await api.post('/extract-url', { jobId, url });
  return data;
};

// ── Step 2: Generate drafts ────────────────────────────────────
export const generateDrafts = async (
  jobId: string
): Promise<{ drafts: Draft[] }> => {
  const { data } = await api.post('/generate-drafts', { jobId });
  return data;
};

// ── Step 2b: Fetch drafts (New) ────────────────────────────────
export const getDrafts = async (
  jobId: string
): Promise<{ drafts: Draft[] }> => {
  const { data } = await api.get<{ drafts: Draft[] }>(`/generate-drafts/${jobId}`);
  return data;
};

// ── Step 3: Select a draft ─────────────────────────────────────
export const selectDraft = async (
  jobId: string,
  draftId: string
): Promise<void> => {
  await api.post('/select-draft', { jobId, draftId });
};

// ── Step 4: Adapt content ──────────────────────────────────────
export const adaptContent = async (
  jobId: string
): Promise<{ adaptations: PlatformContent }> => {
  const { data } = await api.post('/adapt-content', { jobId });
  return data;
};

// ── Step 4b: Fetch adaptations (New) ───────────────────────────
export const getAdaptations = async (
  jobId: string
): Promise<{ adaptations: PlatformContent }> => {
  const { data } = await api.get<{ adaptations: PlatformContent }>(`/adapt-content/${jobId}`);
  return data;
};

// ── Step 5a: Publish now ───────────────────────────────────────
export const publishNow = async (
  jobId: string,
  platforms: string[],
  overrides?: Record<string, unknown>
): Promise<void> => {
  await api.post('/publish', { jobId, platforms, overrides });
};

// ── Step 5b: Schedule ─────────────────────────────────────────
export const schedulePublish = async (
  jobId: string,
  platforms: string[],
  scheduledAt: string,
  overrides?: Record<string, unknown>
): Promise<void> => {
  await api.post('/schedule', { jobId, platforms, scheduledAt, overrides });
};

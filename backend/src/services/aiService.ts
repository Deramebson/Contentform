import OpenAI from 'openai';
import { logger } from './logger';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = process.env.OPENAI_MODEL || 'gpt-4o';
const MAX_RETRIES = 3;

// ── Generic retry wrapper ─────────────────────────────────────
async function withRetry<T>(
  jobId: string,
  step: string,
  fn: () => Promise<T>
): Promise<T> {
  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      if (attempt > 1) {
        await logger.retry({ job_id: jobId, step, message: `Attempt ${attempt}/${MAX_RETRIES}` });
        await new Promise((r) => setTimeout(r, 1000 * attempt)); // backoff
      }
      return await fn();
    } catch (err) {
      lastError = err as Error;
    }
  }
  throw lastError;
}

// ── Summarize scraped URL content ─────────────────────────────
export async function summarizeContent(jobId: string, rawText: string): Promise<string> {
  return withRetry(jobId, 'summarize_content', async () => {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      max_tokens: 600,
      messages: [
        {
          role: 'system',
          content:
            'You are a content analyst. Extract and summarize the core idea, key points, and unique angle from the provided text. Return plain text, no markdown.',
        },
        { role: 'user', content: rawText },
      ],
    });
    return completion.choices[0].message.content ?? '';
  });
}

// ── Types ─────────────────────────────────────────────────────
export interface DraftResult {
  angle: 'tactical' | 'opinion' | 'data_driven';
  title: string;
  meta_description: string;
  body: string;
  keywords: {
    primary: string;
    short_tail: string[];
    long_tail: string[];
  };
  seo_score: number;
  word_count: number;
}

// ── Generate 3 article drafts ─────────────────────────────────
export async function generateDrafts(
  jobId: string,
  topic: string
): Promise<DraftResult[]> {
  const angles: Array<{ angle: DraftResult['angle']; instruction: string }> = [
    {
      angle: 'tactical',
      instruction:
        'Write a step-by-step HOW-TO guide. Focus on practical, actionable advice readers can implement immediately.',
    },
    {
      angle: 'opinion',
      instruction:
        'Write a thought leadership piece with a bold stance. Share a unique perspective or contrarian view that sparks discussion.',
    },
    {
      angle: 'data_driven',
      instruction:
        'Write an analytical piece backed by data, statistics, and research. Quote sources, cite trends, support every claim with evidence.',
    },
  ];

  const drafts = await Promise.all(
    angles.map(({ angle, instruction }) =>
      withRetry(jobId, `generate_draft_${angle}`, async () => {
        const prompt = buildDraftPrompt(topic, instruction);
        const completion = await openai.chat.completions.create({
          model: MODEL,
          temperature: 0.7,
          max_tokens: 2000,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SEO_SYSTEM_PROMPT },
            { role: 'user',   content: prompt },
          ],
        });
        const raw = JSON.parse(completion.choices[0].message.content ?? '{}') as DraftResult;
        raw.angle = angle;
        raw.word_count = raw.body?.split(/\s+/).length ?? 0;
        raw.seo_score = computeSeoScore(raw);
        return raw;
      })
    )
  );

  return drafts;
}

// ── Generate platform adaptations ────────────────────────────
export interface AdaptationResult {
  linkedin: LinkedInContent;
  x: XContent;
  email: EmailContent;
}
export interface LinkedInContent {
  post: string;
  image_suggestion: string;
}
export interface XContent {
  tweet: string;
  thread?: string[];
}
export interface EmailContent {
  subject: string;
  preview_text: string;
  body: string;
}

export async function adaptContent(
  jobId: string,
  draft: DraftResult
): Promise<AdaptationResult> {
  const [linkedin, x, email] = await Promise.all([
    withRetry(jobId, 'adapt_linkedin', () => adaptLinkedIn(draft)),
    withRetry(jobId, 'adapt_x',        () => adaptX(draft)),
    withRetry(jobId, 'adapt_email',    () => adaptEmail(draft)),
  ]);
  return { linkedin, x, email };
}

async function adaptLinkedIn(draft: DraftResult): Promise<LinkedInContent> {
  const completion = await openai.chat.completions.create({
    model: MODEL,
    temperature: 0.6,
    max_tokens: 800,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: LINKEDIN_SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Transform this article into a LinkedIn post.\n\nTitle: ${draft.title}\n\nBody:\n${draft.body}`,
      },
    ],
  });
  return JSON.parse(completion.choices[0].message.content ?? '{}') as LinkedInContent;
}

async function adaptX(draft: DraftResult): Promise<XContent> {
  const completion = await openai.chat.completions.create({
    model: MODEL,
    temperature: 0.7,
    max_tokens: 500,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: X_SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Transform this article into a tweet (and optional thread).\n\nTitle: ${draft.title}\n\nBody:\n${draft.body}`,
      },
    ],
  });
  return JSON.parse(completion.choices[0].message.content ?? '{}') as XContent;
}

async function adaptEmail(draft: DraftResult): Promise<EmailContent> {
  const completion = await openai.chat.completions.create({
    model: MODEL,
    temperature: 0.5,
    max_tokens: 900,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: EMAIL_SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Transform this article into an email newsletter.\n\nTitle: ${draft.title}\n\nBody:\n${draft.body}`,
      },
    ],
  });
  return JSON.parse(completion.choices[0].message.content ?? '{}') as EmailContent;
}

// ── SEO Score Calculator ──────────────────────────────────────
function computeSeoScore(draft: DraftResult): number {
  let score = 0;
  const kw = draft.keywords?.primary?.toLowerCase() ?? '';
  const title = draft.title?.toLowerCase() ?? '';
  const body  = draft.body?.toLowerCase()  ?? '';
  const first100 = body.substring(0, 400).toLowerCase();

  if (title.includes(kw))     score += 20; // Keyword in H1
  if (first100.includes(kw))  score += 15; // Keyword in first ~100 words
  if (draft.meta_description) score += 10;
  if (draft.keywords?.long_tail?.length >= 2)  score += 10;
  if (draft.keywords?.short_tail?.length >= 2) score += 10;
  if ((draft.body.match(/## /g) || []).length >= 2) score += 10; // H2s
  if ((draft.body.match(/### /g) || []).length >= 1) score += 5; // H3s
  if (draft.word_count >= 700) score += 10;
  if (draft.word_count <= 1500) score += 5;
  if (body.includes('[') && body.includes('](')) score += 5; // Links

  return Math.min(score, 100);
}

// ── Prompt Templates ──────────────────────────────────────────
const SEO_SYSTEM_PROMPT = `You are an expert SEO content writer. Generate a long-form article in JSON format with these exact fields:
{
  "title": "H1 title containing the primary keyword",
  "meta_description": "150-160 char SEO meta description",
  "body": "Full markdown article with H2s, H3s, and 700-800 words per major section",
  "keywords": {
    "primary": "main keyword",
    "short_tail": ["2-3 short-tail keywords"],
    "long_tail": ["3-4 long-tail keyword phrases"]
  }
}

SEO RULES (strictly enforced):
- Primary keyword MUST appear in the title
- Primary keyword MUST appear in the first 100 words  
- Use H2 (##) for main sections, H3 (###) for sub-sections
- Include EXACTLY 1 H1 (the title field handles this)
- Paragraphs: max 2-3 sentences
- Reading level: Grade 7
- Include 2-3 internal/external link placeholders [anchor text](URL)
- Include image placeholder: ![Alt text](image-placeholder)
- Distribute keywords naturally — no keyword stuffing`;

const LINKEDIN_SYSTEM_PROMPT = `You are a LinkedIn content expert. Transform articles into engaging LinkedIn posts using the PAS framework. Return JSON:
{
  "post": "Full LinkedIn post text",
  "image_suggestion": "Brief description of ideal image"
}

RULES:
- PAS: Problem → Agitate → Solution structure
- Short paragraphs (2-3 lines max)
- Use bullets with • or ✅
- 3-5 emojis maximum
- End with a clear CTA
- 1300 characters max`;

const X_SYSTEM_PROMPT = `You are a Twitter/X expert. Transform articles into viral tweets. Return JSON:
{
  "tweet": "Main tweet text (max 280 chars)",
  "thread": ["Tweet 2", "Tweet 3", "Tweet 4"] 
}

RULES:
- Start with the most impactful insight
- One idea per tweet
- Punchy, direct language
- Max 2 hashtags total
- Thread only if the topic warrants it`;

const EMAIL_SYSTEM_PROMPT = `You are an email newsletter expert. Transform articles into engaging newsletters. Return JSON:
{
  "subject": "Email subject line",
  "preview_text": "Pre-header preview text (40-90 chars)",
  "body": "Full newsletter body in markdown"
}

RULES:
- 1-3 sentence intro hook
- Skimmable body: use bullets and subheadings
- Optional 'Quick Tip' section
- Clear CTA button text
- Friendly sign-off
- 250-600 words total`;

function buildDraftPrompt(topic: string, angleInstruction: string): string {
  return `TOPIC: ${topic}

ANGLE: ${angleInstruction}

Generate a complete, unique SEO-optimized article on this topic following this angle. The article must be distinct from other angles — different structure, examples, and perspective. Return valid JSON matching the schema exactly.`;
}

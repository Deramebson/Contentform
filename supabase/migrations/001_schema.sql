-- ============================================================
-- Content Generation & Publishing Automation - DB Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. users (mirrors Supabase auth.users — extend as needed)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.users (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email       TEXT UNIQUE NOT NULL,
  full_name   TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 2. content_jobs — one row per pipeline run
-- ============================================================
CREATE TABLE IF NOT EXISTS public.content_jobs (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID REFERENCES public.users(id) ON DELETE CASCADE,
  input_type   TEXT NOT NULL CHECK (input_type IN ('idea', 'url')),
  input_text   TEXT NOT NULL,           -- raw idea or URL
  extracted_summary TEXT,              -- populated if input_type = 'url'
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (
                 status IN (
                   'pending',
                   'extracting_url',
                   'generating_drafts',
                   'drafts_ready',
                   'draft_selected',
                   'adapting',
                   'ready_to_publish',
                   'scheduled',
                   'published',
                   'failed'
                 )
               ),
  error_message TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_jobs_user_id ON public.content_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_content_jobs_status  ON public.content_jobs(status);

-- ============================================================
-- 3. drafts — exactly 3 per content_job
-- ============================================================
CREATE TABLE IF NOT EXISTS public.drafts (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id           UUID NOT NULL REFERENCES public.content_jobs(id) ON DELETE CASCADE,
  angle            TEXT NOT NULL CHECK (angle IN ('tactical', 'opinion', 'data_driven')),
  title            TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  body             TEXT NOT NULL,      -- Full markdown / HTML article body
  keywords         JSONB,             -- { primary, short_tail: [], long_tail: [] }
  seo_score        INTEGER DEFAULT 0 CHECK (seo_score BETWEEN 0 AND 100),
  word_count       INTEGER DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_drafts_job_id ON public.drafts(job_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_drafts_job_angle ON public.drafts(job_id, angle);

-- ============================================================
-- 4. selected_draft — the draft the human picked
-- ============================================================
CREATE TABLE IF NOT EXISTS public.selected_draft (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id      UUID NOT NULL UNIQUE REFERENCES public.content_jobs(id) ON DELETE CASCADE,
  draft_id    UUID NOT NULL REFERENCES public.drafts(id) ON DELETE CASCADE,
  selected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 5. platform_content — adapted content per platform
-- ============================================================
CREATE TABLE IF NOT EXISTS public.platform_content (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id       UUID NOT NULL REFERENCES public.content_jobs(id) ON DELETE CASCADE,
  platform     TEXT NOT NULL CHECK (platform IN ('linkedin', 'x', 'email')),
  content_json JSONB NOT NULL,  -- platform-specific payload (see docs)
  edited_at    TIMESTAMPTZ,     -- set when user edits before publish
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_platform_content_job_id ON public.platform_content(job_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_platform_content_job_platform ON public.platform_content(job_id, platform);

-- ============================================================
-- 6. schedules — for deferred publishing
-- ============================================================
CREATE TABLE IF NOT EXISTS public.schedules (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id       UUID NOT NULL REFERENCES public.content_jobs(id) ON DELETE CASCADE,
  platform     TEXT NOT NULL CHECK (platform IN ('linkedin', 'x', 'email')),
  scheduled_at TIMESTAMPTZ NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (
                 status IN ('pending', 'sent', 'failed', 'cancelled')
               ),
  error_message TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schedules_job_id       ON public.schedules(job_id);
CREATE INDEX IF NOT EXISTS idx_schedules_scheduled_at ON public.schedules(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_schedules_status       ON public.schedules(status);

-- ============================================================
-- 7. logs — full audit trail
-- ============================================================
CREATE TABLE IF NOT EXISTS public.logs (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id     UUID REFERENCES public.content_jobs(id) ON DELETE SET NULL,
  step       TEXT NOT NULL,   -- e.g. 'generate_drafts', 'publish_linkedin'
  status     TEXT NOT NULL CHECK (status IN ('started', 'success', 'error', 'retry')),
  message    TEXT,
  metadata   JSONB,           -- extra context (tokens used, retry count, etc.)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_logs_job_id ON public.logs(job_id);
CREATE INDEX IF NOT EXISTS idx_logs_step   ON public.logs(step);

-- ============================================================
-- Row Level Security (enable but open for now — tighten per user)
-- ============================================================
ALTER TABLE public.users           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_jobs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drafts          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.selected_draft  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs            ENABLE ROW LEVEL SECURITY;

-- Service role bypass (used by backend/n8n with SUPABASE_SERVICE_KEY)
-- Individual user policies would be added here for multi-tenant auth

-- ============================================================
-- Trigger: auto update updated_at timestamp
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_content_jobs_updated_at
  BEFORE UPDATE ON public.content_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_schedules_updated_at
  BEFORE UPDATE ON public.schedules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

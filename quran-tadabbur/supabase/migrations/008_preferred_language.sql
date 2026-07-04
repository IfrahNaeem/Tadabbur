-- User preferred translation language: english | urdu | both
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'english'
  CHECK (preferred_language IN ('english', 'urdu', 'both'));

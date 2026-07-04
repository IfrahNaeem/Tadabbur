-- Multilingual tadabbur reflections (English / Urdu / Both)

ALTER TABLE public.tadabbur_notes
ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'english';

ALTER TABLE public.tadabbur_notes
ADD COLUMN IF NOT EXISTS urdu_content TEXT;

ALTER TABLE public.community_feed
ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'english';

ALTER TABLE public.community_feed
ADD COLUMN IF NOT EXISTS urdu_content TEXT;

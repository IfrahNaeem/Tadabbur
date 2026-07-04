-- User location for prayer times
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS city TEXT DEFAULT 'Faisalabad';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'Pakistan';

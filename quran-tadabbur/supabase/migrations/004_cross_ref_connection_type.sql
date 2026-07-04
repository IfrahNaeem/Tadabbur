-- Add connection_type for client-side filtering
ALTER TABLE public.cross_references
  ADD COLUMN IF NOT EXISTS connection_type TEXT NOT NULL DEFAULT 'theme'
  CHECK (connection_type IN ('word', 'theme', 'story'));

-- Allow authenticated users to manage the shared cross-reference cache
CREATE POLICY "Authenticated can insert cross references"
  ON public.cross_references FOR INSERT
  TO authenticated
  WITH CHECK (TRUE);

CREATE POLICY "Authenticated can delete cross references"
  ON public.cross_references FOR DELETE
  TO authenticated
  USING (TRUE);

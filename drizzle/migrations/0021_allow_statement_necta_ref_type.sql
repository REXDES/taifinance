ALTER TABLE public.necta_classifications
  DROP CONSTRAINT IF EXISTS necta_classifications_necta_ref_type_check;

ALTER TABLE public.necta_classifications
  ADD CONSTRAINT necta_classifications_necta_ref_type_check
  CHECK (necta_ref_type = ANY (ARRAY['sale'::text, 'settlement'::text, 'statement'::text]));
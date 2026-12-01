CREATE TABLE public.necta_classifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  necta_ref_type TEXT NOT NULL DEFAULT 'sale' CHECK (necta_ref_type IN ('sale', 'settlement')),
  necta_ref_id TEXT NOT NULL,
  category_id UUID REFERENCES public.transaction_categories(id) ON DELETE SET NULL,
  subcategory_id UUID REFERENCES public.transaction_subcategories(id) ON DELETE SET NULL,
  description TEXT,
  reconciled_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, necta_ref_type, necta_ref_id)
);

CREATE INDEX idx_necta_classifications_company_ref
  ON public.necta_classifications (company_id, necta_ref_type, necta_ref_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.necta_classifications TO authenticated;
GRANT ALL ON public.necta_classifications TO service_role;

ALTER TABLE public.necta_classifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members manage necta classifications"
  ON public.necta_classifications
  FOR ALL
  TO authenticated
  USING (public.has_company_access(auth.uid(), company_id))
  WITH CHECK (public.has_company_access(auth.uid(), company_id));

CREATE TRIGGER trg_necta_classifications_updated_at
  BEFORE UPDATE ON public.necta_classifications
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.necta_classification_tags (
  classification_id UUID NOT NULL REFERENCES public.necta_classifications(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.finance_tags(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (classification_id, tag_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.necta_classification_tags TO authenticated;
GRANT ALL ON public.necta_classification_tags TO service_role;

ALTER TABLE public.necta_classification_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members manage necta classification tags"
  ON public.necta_classification_tags
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.necta_classifications nc
      WHERE nc.id = classification_id
        AND public.has_company_access(auth.uid(), nc.company_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.necta_classifications nc
      WHERE nc.id = classification_id
        AND public.has_company_access(auth.uid(), nc.company_id)
    )
  );
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS finance_module_enabled boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.guard_company_finance_module()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.finance_module_enabled IS DISTINCT FROM OLD.finance_module_enabled
     AND auth.uid() IS NOT NULL AND NOT public.is_supervisor(auth.uid()) THEN
    RAISE EXCEPTION 'Somente o administrador pode alterar o módulo Gestão Financeira.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER guard_company_finance_module BEFORE UPDATE ON public.companies
FOR EACH ROW EXECUTE FUNCTION public.guard_company_finance_module();
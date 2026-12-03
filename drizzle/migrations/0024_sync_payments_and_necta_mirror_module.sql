UPDATE public.companies
SET necta_mirror_enabled = COALESCE(payments_module_enabled, false)
WHERE necta_mirror_enabled IS DISTINCT FROM COALESCE(payments_module_enabled, false);

COMMENT ON COLUMN public.companies.necta_mirror_enabled IS 'DERIVED: synchronized with payments_module_enabled by sync_company_necta_mirror trigger';

CREATE OR REPLACE FUNCTION public.sync_company_necta_mirror()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  NEW.necta_mirror_enabled := COALESCE(NEW.payments_module_enabled, false);
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS sync_company_necta_mirror ON public.companies;
CREATE TRIGGER sync_company_necta_mirror
BEFORE INSERT OR UPDATE ON public.companies
FOR EACH ROW
EXECUTE FUNCTION public.sync_company_necta_mirror();
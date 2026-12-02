ALTER POLICY "Authenticated can read role permissions" ON public.role_permissions TO authenticated
USING (
  public.is_supervisor(auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE role_permissions.role_key = CASE WHEN ur.custom_role_id IS NOT NULL THEN ur.custom_role_id::text ELSE ur.role::text END
    AND (
      ur.user_id = auth.uid()
      OR (public.has_role(auth.uid(), 'gerente'::public.app_role) AND EXISTS (
        SELECT 1 FROM public.user_companies uc
        WHERE uc.user_id = ur.user_id AND public.has_company_access(auth.uid(), uc.company_id)
      ))
    )
  )
);

ALTER POLICY "Authenticated can read custom roles" ON public.custom_roles TO authenticated
USING (
  public.is_supervisor(auth.uid())
  OR created_by = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.custom_role_id = custom_roles.id
    AND (
      ur.user_id = auth.uid()
      OR (public.has_role(auth.uid(), 'gerente'::public.app_role) AND EXISTS (
        SELECT 1 FROM public.user_companies uc
        WHERE uc.user_id = ur.user_id AND public.has_company_access(auth.uid(), uc.company_id)
      ))
    )
  )
);

DROP POLICY "System can create notifications" ON public.notifications;
REVOKE INSERT ON public.notifications FROM anon, authenticated;
GRANT INSERT ON public.notifications TO service_role;

DROP POLICY "Anon can update biometry rows (token-gated server-side)" ON public.credit_biometry;
DROP POLICY "Anon can view biometry rows (token-gated server-side)" ON public.credit_biometry;
REVOKE SELECT, UPDATE ON public.credit_biometry FROM anon;

DROP POLICY "Anon can read credit-documents (gated by edge function)" ON storage.objects;

ALTER POLICY "statement receipts read" ON storage.objects TO authenticated
USING (
  bucket_id = 'statement-receipts'
  AND CASE WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN public.has_company_access(auth.uid(), (storage.foldername(name))[1]::uuid)
    ELSE false END
);

ALTER POLICY "statement receipts update" ON storage.objects TO authenticated
USING (
  bucket_id = 'statement-receipts'
  AND CASE WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN public.has_company_access(auth.uid(), (storage.foldername(name))[1]::uuid)
    ELSE false END
)
WITH CHECK (
  bucket_id = 'statement-receipts'
  AND CASE WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN public.has_company_access(auth.uid(), (storage.foldername(name))[1]::uuid)
    ELSE false END
);

ALTER POLICY "statement receipts delete" ON storage.objects TO authenticated
USING (
  bucket_id = 'statement-receipts'
  AND CASE WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN public.has_company_access(auth.uid(), (storage.foldername(name))[1]::uuid)
    ELSE false END
);
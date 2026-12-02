import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export function useCompanyFinanceFlag(companyId: string | null) {
  const { user, loading: authLoading } = useAuth();
  const query = useQuery({
    queryKey: ['company-finance-module', user?.id, companyId],
    enabled: !!companyId && !!user && !authLoading,
    queryFn: async () => {
      if (!companyId) return false;
      const { data, error } = await supabase.from('companies')
        .select('finance_module_enabled').eq('id', companyId).single();
      if (error) throw error;
      return data.finance_module_enabled;
    },
  });
  return { enabled: query.data === true, loading: query.isLoading, refetch: query.refetch };
}
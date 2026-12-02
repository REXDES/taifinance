import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { parseLocalDate } from '@/lib/dateUtils';
import { usePaymentsBrand } from '@/contexts/ModuleBrandingContext';

export interface StatementEntry {
  id: string;
  date: string;
  time?: string | null;
  description: string;
  type: 'income' | 'expense' | 'transfer_in' | 'transfer_out' | 'neutral';
  amount: number;
  balance: number;
  category?: string;
  subcategory?: string;
  accountName?: string;
  relatedAccount?: string;
  /** 'necta' quando a linha vem da conta espelho (somente leitura). */
  source?: 'necta';
  categoryId?: string | null;
  subcategoryId?: string | null;
  tagIds?: string[];
  categorySource?: string | null;
  eventKind?: 'sales_batch' | 'bank_transfer' | 'fee' | 'opening_balance' | 'other';
  eventLabel?: string | null;
  canExpandSales?: boolean;
}

export interface NectaBankingBalance {
  available: number;
  blocked: number;
  total: number;
  anticipation_available?: number | null;
}

export function useAccountStatement(
  accountId: string | null,
  startDate?: string,
  endDate?: string,
  categoryId?: string,
  subcategoryId?: string,
  companyId?: string | null
) {
  const [entries, setEntries] = useState<StatementEntry[]>([]);
  const [account, setAccount] = useState<{ id: string; name: string; initial_balance: number; is_mirror?: boolean } | null>(null);
  const [nectaBalance, setNectaBalance] = useState<NectaBankingBalance | null>(null);
  const [nectaWarning, setNectaWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const paymentsName = usePaymentsBrand().name;
  const displayAccount = useMemo(() => account?.is_mirror
    ? { ...account, name: `Conta ${paymentsName}` }
    : account, [account, paymentsName]);

  const hasFilter = !!accountId || !!categoryId || !!subcategoryId;

  const fetchStatement = useCallback(async (forceRefresh = false) => {
    if (!hasFilter) {
      setEntries([]);
      setAccount(null);
      setNectaBalance(null);
      setNectaWarning(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setNectaBalance(null);
    setNectaWarning(null);

    try {
      // If filtering by account, fetch account info
      let mirrorAccount = false;
      if (accountId) {
        const { data: accountData, error: accountError } = await supabase
          .from('accounts')
          .select('id, name, initial_balance, source, is_mirror')
          .eq('id', accountId)
          .single();
        if (accountError) throw accountError;
        mirrorAccount = (accountData as any)?.source === 'necta' || !!(accountData as any)?.is_mirror;
        setAccount({ ...accountData, is_mirror: mirrorAccount });
      } else {
        setAccount(null);
      }

      // Conta Pagando.net (Necta): consulta ao vivo o extrato bancário oficial + classificações salvas.
      if (mirrorAccount) {
        if (!companyId) {
          setEntries([]);
          setLoading(false);
          return;
        }
        const { data: fnData, error: fnError } = await supabase.functions.invoke('necta-api', {
          body: {
            action: 'banking_statement',
            company_id: companyId,
            start_date: startDate || undefined,
            end_date: endDate || undefined,
            force_refresh: forceRefresh,
          },
        });
        if (fnError) throw fnError;
        if (fnData?.error) throw new Error(fnData.error);

        setNectaBalance((fnData?.balance ?? null) as NectaBankingBalance | null);
        setNectaWarning(fnData?.warning ?? null);

        const rawItems: Array<{
          ref_id: string;
          date: string;
          time?: string | null;
          description: string;
          event_kind?: 'sales_batch' | 'bank_transfer' | 'fee' | 'other';
          event_label?: string | null;
          can_expand_sales?: boolean;
          direction: 'in' | 'out' | 'neutral';
          amount: number;
          balance: number | null;
        }> = fnData?.items ?? [];

        const refIds = Array.from(new Set(rawItems.map((i) => i.ref_id).filter(Boolean)));
        const classMap = new Map<string, any>();
        if (refIds.length > 0) {
          const { data: classRows } = await supabase
            .from('necta_classifications')
            .select('necta_ref_id, category_id, subcategory_id, description, category:transaction_categories(name), subcategory:transaction_subcategories(name), necta_classification_tags(tag_id)')
            .eq('company_id', companyId)
            .eq('necta_ref_type', 'statement')
            .in('necta_ref_id', refIds);
          for (const row of classRows ?? []) {
            classMap.set(row.necta_ref_id, row);
          }
        }

        const openingBal = Number.isFinite(Number(fnData?.opening_balance)) ? Number(fnData.opening_balance) : 0;
        let runningBal = openingBal;
        let mirrorEntries: StatementEntry[] = rawItems.map((row) => {
          if (row.balance !== null && Number.isFinite(row.balance)) {
            runningBal = row.balance;
          } else if (row.direction === 'in') {
            runningBal += Number(row.amount);
          } else if (row.direction === 'out') {
            runningBal -= Number(row.amount);
          }
          runningBal = Number(runningBal.toFixed(2));
          const cls = classMap.get(row.ref_id);
          return {
            id: row.ref_id,
            date: row.date,
            time: row.time ?? null,
            description: cls?.description || row.description,
            type: row.direction === 'out' ? 'expense' : row.direction === 'neutral' ? 'neutral' : 'income',
            amount: Number(row.amount),
            balance: runningBal,
            category: cls?.category?.name,
            subcategory: cls?.subcategory?.name,
            source: 'necta',
            categoryId: cls?.category_id ?? null,
            subcategoryId: cls?.subcategory_id ?? null,
            tagIds: (cls?.necta_classification_tags ?? []).map((tag: { tag_id: string }) => tag.tag_id),
            categorySource: cls?.category_id ? 'manual' : null,
            eventKind: row.event_kind ?? 'other',
            eventLabel: row.event_label ?? null,
            canExpandSales: Boolean(row.can_expand_sales),
          };
        });

        if (categoryId) {
          mirrorEntries = mirrorEntries.filter((e) => e.categoryId === categoryId);
        }
        if (subcategoryId) {
          mirrorEntries = mirrorEntries.filter((e) => e.subcategoryId === subcategoryId);
        }

        if (!categoryId && !subcategoryId) {
          const openingDate = startDate || rawItems[0]?.date || new Date().toISOString().slice(0, 10);
          mirrorEntries = [
            {
              id: `necta-opening-${openingDate}`,
              date: openingDate,
              time: null,
              description: 'Saldo Anterior (Agenda a Receber)',
              type: 'neutral',
              amount: 0,
              balance: openingBal,
              source: 'necta',
              eventKind: 'opening_balance',
              eventLabel: 'Saldo Anterior',
              canExpandSales: false,
            },
            ...mirrorEntries,
          ];
        }

        setEntries(mirrorEntries);
        setLoading(false);
        return;
      }

      // Fetch transactions
      let transactionsQuery = supabase
        .from('transactions')
        .select(`
          id, date, description, type, amount,
          category:transaction_categories(name),
          subcategory:transaction_subcategories(name),
          account:accounts(name)
        `)
        .order('date', { ascending: true })
        .order('created_at', { ascending: true });

      if (accountId) transactionsQuery = transactionsQuery.eq('account_id', accountId);
      else if (companyId) transactionsQuery = transactionsQuery.eq('company_id', companyId);
      if (startDate) transactionsQuery = transactionsQuery.gte('date', startDate);
      if (endDate) transactionsQuery = transactionsQuery.lte('date', endDate);
      if (categoryId) transactionsQuery = transactionsQuery.eq('category_id', categoryId);
      if (subcategoryId) transactionsQuery = transactionsQuery.eq('subcategory_id', subcategoryId);

      const allEntries: StatementEntry[] = [];

      if (accountId) {
        // With account: include transfers and calculate running balance
        let transfersInQuery = supabase
          .from('transfers')
          .select(`id, date, description, amount, from_account:accounts!transfers_from_account_id_fkey(name)`)
          .eq('to_account_id', accountId)
          .order('date', { ascending: true });
        if (startDate) transfersInQuery = transfersInQuery.gte('date', startDate);
        if (endDate) transfersInQuery = transfersInQuery.lte('date', endDate);

        let transfersOutQuery = supabase
          .from('transfers')
          .select(`id, date, description, amount, to_account:accounts!transfers_to_account_id_fkey(name)`)
          .eq('from_account_id', accountId)
          .order('date', { ascending: true });
        if (startDate) transfersOutQuery = transfersOutQuery.gte('date', startDate);
        if (endDate) transfersOutQuery = transfersOutQuery.lte('date', endDate);

        // Only include transfers if not filtering by category
        const shouldIncludeTransfers = !categoryId && !subcategoryId;

        const [transactionsRes, transfersInRes, transfersOutRes] = await Promise.all([
          transactionsQuery,
          shouldIncludeTransfers ? transfersInQuery : Promise.resolve({ data: [], error: null }),
          shouldIncludeTransfers ? transfersOutQuery : Promise.resolve({ data: [], error: null }),
        ]);

        if (transactionsRes.error) throw transactionsRes.error;
        if (transfersInRes.error) throw transfersInRes.error;
        if (transfersOutRes.error) throw transfersOutRes.error;

        (transactionsRes.data || []).forEach((t: any) => {
          allEntries.push({
            id: t.id, date: t.date, description: t.description,
            type: t.type as 'income' | 'expense', amount: Number(t.amount), balance: 0,
            category: t.category?.name, subcategory: t.subcategory?.name,
          });
        });

        (transfersInRes.data || []).forEach((t: any) => {
          allEntries.push({
            id: `transfer-in-${t.id}`, date: t.date,
            description: t.description || `Transferência de ${t.from_account?.name}`,
            type: 'transfer_in', amount: Number(t.amount), balance: 0,
            relatedAccount: t.from_account?.name,
          });
        });

        (transfersOutRes.data || []).forEach((t: any) => {
          allEntries.push({
            id: `transfer-out-${t.id}`, date: t.date,
            description: t.description || `Transferência para ${t.to_account?.name}`,
            type: 'transfer_out', amount: Number(t.amount), balance: 0,
            relatedAccount: t.to_account?.name,
          });
        });
      } else {
        // Without account: only transactions (category/subcategory filter)
        const transactionsRes = await transactionsQuery;
        if (transactionsRes.error) throw transactionsRes.error;

        (transactionsRes.data || []).forEach((t: any) => {
          allEntries.push({
            id: t.id, date: t.date, description: t.description,
            type: t.type as 'income' | 'expense', amount: Number(t.amount), balance: 0,
            category: t.category?.name, subcategory: t.subcategory?.name,
            accountName: t.account?.name,
          });
        });
      }

      // Sort by date
      allEntries.sort((a, b) => parseLocalDate(a.date).getTime() - parseLocalDate(b.date).getTime());

      // Calculate running balance only when filtering by account
      if (accountId) {
        const { data: accountData } = await supabase
          .from('accounts')
          .select('initial_balance')
          .eq('id', accountId)
          .single();

        let runningBalance = Number(accountData?.initial_balance || 0);

        if (startDate) {
          const { data: priorTransactions } = await supabase
            .from('transactions').select('type, amount').eq('account_id', accountId).lt('date', startDate);
          const { data: priorTransfersIn } = await supabase
            .from('transfers').select('amount').eq('to_account_id', accountId).lt('date', startDate);
          const { data: priorTransfersOut } = await supabase
            .from('transfers').select('amount').eq('from_account_id', accountId).lt('date', startDate);

          (priorTransactions || []).forEach((t: any) => {
            runningBalance += t.type === 'income' ? Number(t.amount) : -Number(t.amount);
          });
          (priorTransfersIn || []).forEach((t: any) => { runningBalance += Number(t.amount); });
          (priorTransfersOut || []).forEach((t: any) => { runningBalance -= Number(t.amount); });
        }

        allEntries.forEach(entry => {
          if (entry.type === 'income' || entry.type === 'transfer_in') {
            runningBalance += entry.amount;
          } else {
            runningBalance -= entry.amount;
          }
          entry.balance = runningBalance;
        });
      }

      setEntries(allEntries);
    } catch (error: any) {
      console.error('Error fetching statement:', error);
      toast({ title: 'Erro ao carregar extrato', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [accountId, startDate, endDate, categoryId, subcategoryId, companyId, hasFilter, toast]);

  useEffect(() => {
    fetchStatement();
  }, [fetchStatement]);

  const totals = useMemo(() => {
    const income = entries
      .filter(e => e.type === 'income' || e.type === 'transfer_in')
      .reduce((sum, e) => sum + e.amount, 0);
    const expense = entries
      .filter(e => e.type === 'expense' || e.type === 'transfer_out')
      .reduce((sum, e) => sum + e.amount, 0);
    return { income, expense, net: income - expense };
  }, [entries]);

  return { entries, account: displayAccount, nectaBalance, nectaWarning, loading, totals, refetch: fetchStatement };
}

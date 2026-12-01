import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type NectaRefType = 'sale' | 'settlement';

export interface NectaLiveMovement {
  ref_type: NectaRefType;
  ref_id: string;
  date: string;
  description: string;
  payer_name: string | null;
  payer_document: string | null;
  payment_method: string | null;
  status: string;
  gross_amount: number;
  fee_amount: number;
  net_amount: number;
  direction: 'in' | 'out';
}

export interface NectaClassification {
  id: string;
  company_id: string;
  necta_ref_type: NectaRefType;
  necta_ref_id: string;
  category_id: string | null;
  subcategory_id: string | null;
  description: string | null;
  reconciled_at: string | null;
  tag_ids: string[];
}

export interface NectaLiveBalance {
  available: number;
  pending: number;
  source: 'api' | 'summary';
}

export interface NectaMovementFilters {
  kind: 'sales' | 'settlements' | 'all';
  startDate: string;
  endDate: string;
  status: string;
  page: number;
  limit: number;
}

export function useNectaLiveMovements(companyId: string | null, filters: NectaMovementFilters) {
  const [items, setItems] = useState<NectaLiveMovement[]>([]);
  const [classifications, setClassifications] = useState<Record<string, NectaClassification>>({});
  const [balance, setBalance] = useState<NectaLiveBalance | null>(null);
  const [total, setTotal] = useState(0);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const keyOf = (type: NectaRefType, id: string) => `${type}:${id}`;

  const loadClassifications = useCallback(async (cid: string, list: NectaLiveMovement[]) => {
    const ids = Array.from(new Set(list.map((i) => i.ref_id).filter(Boolean)));
    if (!ids.length) {
      setClassifications({});
      return;
    }
    const { data, error: cErr } = await supabase
      .from('necta_classifications')
      .select('id, company_id, necta_ref_type, necta_ref_id, category_id, subcategory_id, description, reconciled_at, necta_classification_tags(tag_id)')
      .eq('company_id', cid)
      .in('necta_ref_id', ids);
    if (cErr) {
      console.error('Erro ao carregar classificações Necta:', cErr);
      return;
    }
    const map: Record<string, NectaClassification> = {};
    for (const row of data ?? []) {
      const refType = row.necta_ref_type as NectaRefType;
      const tags = Array.isArray(row.necta_classification_tags)
        ? row.necta_classification_tags.map((t: { tag_id: string }) => t.tag_id)
        : [];
      map[keyOf(refType, row.necta_ref_id)] = {
        id: row.id,
        company_id: row.company_id,
        necta_ref_type: refType,
        necta_ref_id: row.necta_ref_id,
        category_id: row.category_id,
        subcategory_id: row.subcategory_id,
        description: row.description,
        reconciled_at: row.reconciled_at,
        tag_ids: tags,
      };
    }
    setClassifications(map);
  }, []);

  const fetchMovements = useCallback(async (forceRefresh = false) => {
    if (!companyId) {
      setItems([]);
      setClassifications({});
      setBalance(null);
      setTotal(0);
      return;
    }
    setLoading(true);
    setError(null);
    setWarning(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('necta-api', {
        body: {
          action: 'list_movements',
          company_id: companyId,
          kind: filters.kind,
          start_date: filters.startDate || undefined,
          end_date: filters.endDate || undefined,
          status: filters.status,
          page: filters.page,
          limit: filters.limit,
          force_refresh: forceRefresh,
        },
      });
      if (fnErr) throw new Error(fnErr.message);
      if (data?.error) throw new Error(data.error);
      const list = (data?.items ?? []) as NectaLiveMovement[];
      setItems(list);
      setTotal(Number(data?.total ?? list.length));
      setBalance((data?.balance ?? null) as NectaLiveBalance | null);
      setWarning(data?.warning ?? null);
      await loadClassifications(companyId, list);
    } catch (e) {
      setError((e as Error).message || 'Não foi possível consultar a Pagando.net.');
    } finally {
      setLoading(false);
    }
  }, [companyId, filters.kind, filters.startDate, filters.endDate, filters.status, filters.page, filters.limit, loadClassifications]);

  useEffect(() => {
    fetchMovements(false);
  }, [fetchMovements]);

  const saveClassification = useCallback(async (
    item: NectaLiveMovement,
    input: {
      category_id: string | null;
      subcategory_id: string | null;
      description: string | null;
      reconciled: boolean;
      tag_ids: string[];
    },
  ) => {
    if (!companyId) return;
    const { data: userData } = await supabase.auth.getUser();
    const reconciledAt = input.reconciled ? new Date().toISOString() : null;
    const { data: saved, error: upErr } = await supabase
      .from('necta_classifications')
      .upsert(
        {
          company_id: companyId,
          necta_ref_type: item.ref_type,
          necta_ref_id: item.ref_id,
          category_id: input.category_id,
          subcategory_id: input.subcategory_id,
          description: input.description?.trim() || null,
          reconciled_at: reconciledAt,
          created_by: userData?.user?.id ?? null,
        },
        { onConflict: 'company_id,necta_ref_type,necta_ref_id' },
      )
      .select('id, company_id, necta_ref_type, necta_ref_id, category_id, subcategory_id, description, reconciled_at')
      .single();
    if (upErr) throw upErr;

    await supabase.from('necta_classification_tags').delete().eq('classification_id', saved.id);
    if (input.tag_ids.length) {
      const { error: tagErr } = await supabase
        .from('necta_classification_tags')
        .insert(input.tag_ids.map((tag_id) => ({ classification_id: saved.id, tag_id })));
      if (tagErr) throw tagErr;
    }

    setClassifications((prev) => ({
      ...prev,
      [keyOf(item.ref_type, item.ref_id)]: {
        id: saved.id,
        company_id: saved.company_id,
        necta_ref_type: saved.necta_ref_type as NectaRefType,
        necta_ref_id: saved.necta_ref_id,
        category_id: saved.category_id,
        subcategory_id: saved.subcategory_id,
        description: saved.description,
        reconciled_at: saved.reconciled_at,
        tag_ids: input.tag_ids,
      },
    }));
  }, [companyId]);

  return { items, classifications, balance, total, warning, error, loading, refetch: fetchMovements, saveClassification, keyOf };
}
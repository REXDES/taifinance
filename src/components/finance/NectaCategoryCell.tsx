import { useEffect, useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { TransactionCategory } from '@/hooks/useTransactionCategories';
import { TagPicker } from './TagPicker';

interface Props {
  entryId: string;
  companyId: string;
  description: string;
  counterparty?: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  tagIds?: string[];
  categorySource?: string | null;
  categories: TransactionCategory[];
  onSaved?: () => void;
}

/** Categorização de uma linha da Conta Necta, com memória para os próximos. */
export function NectaCategoryCell({
  entryId, companyId, description, counterparty,
  categoryId, subcategoryId, tagIds = [], categorySource, categories, onSaved,
}: Props) {
  const [category, setCategory] = useState(categoryId ?? '');
  const [subcategory, setSubcategory] = useState(subcategoryId ?? '');
  const [saving, setSaving] = useState(false);
  const [tags, setTags] = useState(tagIds);
  useEffect(() => {
    setCategory(categoryId ?? '');
    setSubcategory(subcategoryId ?? '');
    setTags(tagIds);
  }, [entryId, companyId, categoryId, subcategoryId, tagIds.join(',')]);

  const subcategories = categories.find(c => c.id === category)?.subcategories ?? [];

  const save = async (nextCategory: string, nextSubcategory: string) => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('necta_classifications')
        .upsert(
          {
            company_id: companyId,
            necta_ref_type: 'statement',
            necta_ref_id: entryId,
            category_id: nextCategory || null,
            subcategory_id: nextSubcategory || null,
          },
          { onConflict: 'company_id,necta_ref_type,necta_ref_id' }
        );
      if (error) throw error;
      toast.success('Lançamento categorizado');
      onSaved?.();
    } catch (error: any) {
      setCategory(categoryId ?? '');
      setSubcategory(subcategoryId ?? '');
      toast.error('Erro ao categorizar', { description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const saveTags = async (nextTags: string[]) => {
    if (saving) return;
    const previousTags = tags;
    setTags(nextTags);
    setSaving(true);
    try {
      const { data: classification, error } = await supabase
        .from('necta_classifications')
        .upsert({ company_id: companyId, necta_ref_type: 'statement', necta_ref_id: entryId },
          { onConflict: 'company_id,necta_ref_type,necta_ref_id' })
        .select('id').single();
      if (error) throw error;
      const added = nextTags.filter(id => !previousTags.includes(id));
      const removed = previousTags.filter(id => !nextTags.includes(id));
      if (added.length) {
        const { error: insertError } = await supabase.from('necta_classification_tags')
          .upsert(added.map(tag_id => ({ classification_id: classification.id, tag_id })),
            { onConflict: 'classification_id,tag_id' });
        if (insertError) throw insertError;
      }
      if (removed.length) {
        const { error: deleteError } = await supabase.from('necta_classification_tags')
          .delete().eq('classification_id', classification.id).in('tag_id', removed);
        if (deleteError) throw deleteError;
      }
      toast.success('Tags atualizadas');
      onSaved?.();
    } catch (error: any) {
      setTags(previousTags);
      toast.error('Erro ao atualizar tags', { description: error.message });
      onSaved?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-1 min-w-[180px]">
      <Select
        value={category || 'none'}
        disabled={saving}
        onValueChange={(v) => {
          const next = v === 'none' ? '' : v;
          setCategory(next);
          setSubcategory('');
          save(next, '');
        }}
      >
        <SelectTrigger aria-label="Categoria do lançamento" className="h-8 text-xs"><SelectValue placeholder="Categorizar" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Sem categoria</SelectItem>
          {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
        </SelectContent>
      </Select>
      {subcategories.length > 0 && (
        <Select
          value={subcategory || 'none'}
          disabled={saving}
          onValueChange={(v) => {
            const next = v === 'none' ? '' : v;
            setSubcategory(next);
            save(category, next);
          }}
        >
          <SelectTrigger aria-label="Subcategoria do lançamento" className="h-8 text-xs"><SelectValue placeholder="Subcategoria" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sem subcategoria</SelectItem>
            {subcategories.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      <fieldset disabled={saving} className="min-w-0" aria-label="Tags do lançamento">
        <TagPicker companyId={companyId} value={tags} onChange={saveTags}
          size="sm" placeholder="Selecionar tags..." className="text-xs" />
      </fieldset>
      {categorySource && categorySource !== 'manual' && category && (
        <Badge variant="outline" className="w-fit text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/30">
          Sugerida
        </Badge>
      )}
    </div>
  );
}

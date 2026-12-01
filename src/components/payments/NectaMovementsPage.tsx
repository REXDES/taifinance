import { useMemo, useState } from 'react';
import { RefreshCw, Tag as TagIcon, CheckCircle2, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { useTransactionCategories } from '@/hooks/useTransactionCategories';
import { TagPicker } from '@/components/finance/TagPicker';
import { useFinanceTags } from '@/hooks/useFinanceTags';
import {
  useNectaLiveMovements,
  type NectaLiveMovement,
  type NectaMovementFilters,
} from '@/hooks/useNectaLiveMovements';

const fmtBRL = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const fmtDate = (iso: string) => {
  if (!iso) return '—';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('pt-BR');
};

const defaultMonthRange = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const end = now.toISOString().slice(0, 10);
  return { start, end };
};

const statusLabel: Record<string, string> = {
  paid: 'Pago',
  settled: 'Liquidado',
  pending: 'Pendente',
  waiting_payment: 'Aguardando',
  canceled: 'Cancelado',
  refunded: 'Estornado',
};

export function NectaMovementsPage({ companyId }: { companyId: string | null }) {
  const initial = useMemo(defaultMonthRange, []);
  const [filters, setFilters] = useState<NectaMovementFilters>({
    kind: 'sales',
    startDate: initial.start,
    endDate: initial.end,
    status: 'all',
    page: 1,
    limit: 50,
  });

  const { items, classifications, balance, total, warning, error, loading, refetch, saveClassification, keyOf } =
    useNectaLiveMovements(companyId, filters);
  const { categories } = useTransactionCategories(companyId);
  const { tags } = useFinanceTags(companyId);

  const [editing, setEditing] = useState<NectaLiveMovement | null>(null);
  const [catId, setCatId] = useState<string>('none');
  const [subId, setSubId] = useState<string>('none');
  const [desc, setDesc] = useState('');
  const [reconciled, setReconciled] = useState(false);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);
  const selectedCategory = catId !== 'none' ? catMap.get(catId) : undefined;

  const openClassify = (item: NectaLiveMovement) => {
    const existing = classifications[keyOf(item.ref_type, item.ref_id)];
    setEditing(item);
    setCatId(existing?.category_id ?? 'none');
    setSubId(existing?.subcategory_id ?? 'none');
    setDesc(existing?.description ?? '');
    setReconciled(Boolean(existing?.reconciled_at));
    setTagIds(existing?.tag_ids ?? []);
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await saveClassification(editing, {
        category_id: catId === 'none' ? null : catId,
        subcategory_id: subId === 'none' ? null : subId,
        description: desc,
        reconciled,
        tag_ids: tagIds,
      });
      toast.success('Classificação salva.');
      setEditing(null);
    } catch (e) {
      toast.error((e as Error).message || 'Erro ao salvar classificação.');
    } finally {
      setSaving(false);
    }
  };

  const classifiedCount = items.filter((i) => Boolean(classifications[keyOf(i.ref_type, i.ref_id)])).length;
  const pageNetSum = items.reduce((acc, i) => acc + i.net_amount, 0);
  const totalPages = Math.max(1, Math.ceil(total / filters.limit));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Movimentações Pagando.net</h1>
          <p className="text-sm text-muted-foreground">
            Consulta ao vivo na Pagando.net. Só a sua classificação é gravada no Tai Finance.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch(true)} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border bg-card p-3">
          <div className="text-xs text-muted-foreground">
            {balance?.source === 'api' ? 'Saldo disponível (Pagando.net)' : 'Total líquido no período'}
          </div>
          <div className="text-lg font-semibold mt-1">{balance ? fmtBRL(balance.available) : '—'}</div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="text-xs text-muted-foreground">A receber / pendente</div>
          <div className="text-lg font-semibold mt-1">{balance ? fmtBRL(balance.pending) : '—'}</div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="text-xs text-muted-foreground">Soma líquida na página ({items.length})</div>
          <div className="text-lg font-semibold mt-1">{fmtBRL(pageNetSum)}</div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="text-xs text-muted-foreground">Classificados nesta página</div>
          <div className="text-lg font-semibold mt-1">{classifiedCount} / {items.length}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3">
        <div className="space-y-1">
          <Label className="text-xs">Tipo</Label>
          <Select value={filters.kind} onValueChange={(v) => setFilters((f) => ({ ...f, kind: v as NectaMovementFilters['kind'], page: 1 }))}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="sales">Vendas</SelectItem>
              <SelectItem value="settlements">Liquidações</SelectItem>
              <SelectItem value="all">Vendas + Liquidações</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">De</Label>
          <Input type="date" value={filters.startDate} onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value, page: 1 }))} className="w-40" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Até</Label>
          <Input type="date" value={filters.endDate} onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value, page: 1 }))} className="w-40" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Status</Label>
          <Select value={filters.status} onValueChange={(v) => setFilters((f) => ({ ...f, status: v, page: 1 }))}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="paid">Pago</SelectItem>
              <SelectItem value="pending">Pendente</SelectItem>
              <SelectItem value="canceled">Cancelado</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {warning && !error && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{warning}</AlertDescription>
        </Alert>
      )}

      <div className="rounded-lg border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Descrição / Pagador</TableHead>
              <TableHead>Meio</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Líquido</TableHead>
              <TableHead>Classificação</TableHead>
              <TableHead className="text-right">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Consultando Pagando.net…</TableCell></TableRow>
            ) : items.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Nenhuma movimentação encontrada para o período.</TableCell></TableRow>
            ) : items.map((item) => {
              const cls = classifications[keyOf(item.ref_type, item.ref_id)];
              const cat = cls?.category_id ? catMap.get(cls.category_id) : undefined;
              const sub = cat?.subcategories?.find((s) => s.id === cls?.subcategory_id);
              return (
                <TableRow key={keyOf(item.ref_type, item.ref_id)}>
                  <TableCell className="whitespace-nowrap">{fmtDate(item.date)}</TableCell>
                  <TableCell>
                    <div className="font-medium">{cls?.description || item.description}</div>
                    {item.payer_name && <div className="text-xs text-muted-foreground">{item.payer_name}</div>}
                  </TableCell>
                  <TableCell><Badge variant="outline">{item.payment_method || item.ref_type}</Badge></TableCell>
                  <TableCell><Badge variant="secondary">{statusLabel[item.status] || item.status}</Badge></TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <div className="font-medium">{fmtBRL(item.net_amount)}</div>
                    {item.fee_amount > 0 && <div className="text-xs text-muted-foreground">Bruto {fmtBRL(item.gross_amount)}</div>}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1">
                      {cat ? (
                        <Badge variant="outline">{cat.name}{sub ? ` / ${sub.name}` : ''}</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">Sem categoria</span>
                      )}
                      {cls?.tag_ids.map((tid) => {
                        const t = tagMap.get(tid);
                        return t ? <Badge key={tid} variant="secondary" className="text-xs">{t.name}</Badge> : null;
                      })}
                      {cls?.reconciled_at && <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-label="Conciliado" />}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => openClassify(item)}>
                      <TagIcon className="w-4 h-4 mr-1" />
                      {cls ? 'Editar' : 'Classificar'}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Página {filters.page} de {totalPages} ({total} registros)</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={filters.page <= 1 || loading} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>
            <ChevronLeft className="w-4 h-4" /> Anterior
          </Button>
          <Button variant="outline" size="sm" disabled={filters.page >= totalPages || loading} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>
            Próxima <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Dialog open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="overflow-y-auto max-h-[85vh]">
          <DialogHeader>
            <DialogTitle>Classificar movimentação Pagando.net</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="rounded-md bg-muted/50 p-3 text-sm space-y-1">
                <div className="font-medium">{editing.description}</div>
                <div className="text-xs text-muted-foreground">
                  {fmtDate(editing.date)} · Líquido {fmtBRL(editing.net_amount)} · ID {editing.ref_id}
                </div>
              </div>
              <div className="space-y-1">
                <Label>Categoria</Label>
                <Select value={catId} onValueChange={(v) => { setCatId(v); setSubId('none'); }}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem categoria</SelectItem>
                    {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {selectedCategory && (selectedCategory.subcategories?.length ?? 0) > 0 && (
                <div className="space-y-1">
                  <Label>Subcategoria</Label>
                  <Select value={subId} onValueChange={setSubId}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Sem subcategoria</SelectItem>
                      {selectedCategory.subcategories.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {companyId && (
                <div className="space-y-1">
                  <Label>Tags</Label>
                  <TagPicker companyId={companyId} value={tagIds} onChange={setTagIds} />
                </div>
              )}
              <div className="space-y-1">
                <Label>Descrição personalizada (opcional)</Label>
                <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} placeholder="Deixe em branco para usar o texto da Pagando.net" />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="necta-rec" checked={reconciled} onCheckedChange={(v) => setReconciled(Boolean(v))} />
                <Label htmlFor="necta-rec">Marcar como conciliado</Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? 'Salvando…' : 'Salvar classificação'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
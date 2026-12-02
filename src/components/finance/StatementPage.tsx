import { PaymentsBrandName, paymentsBrandName } from '@/contexts/ModuleBrandingContext';
import { useState, useCallback, useEffect, useMemo } from 'react';
import { useAccounts } from '@/hooks/useAccounts';
import { useAccountStatement, StatementEntry } from '@/hooks/useAccountStatement';
import { useTransactionCategories } from '@/hooks/useTransactionCategories';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, ArrowRightLeft, FileDown, RefreshCw, Search, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TagPicker } from './TagPicker';
import TagBadges from './TagBadges';
import { fetchTagsForRecords, findRecordIdsByTags } from '@/hooks/useFinanceTags';
import { NectaCategoryCell } from './NectaCategoryCell';
import { NectaBatchSalesDrawer } from './NectaBatchSalesDrawer';
import { NectaSettlementDrawer } from './NectaSettlementDrawer';
import { NectaReceivablesDrawer } from './NectaReceivablesDrawer';
import { parseLocalDate } from '@/lib/dateUtils';
import { AccountName } from '@/components/AccountName';

interface StatementPageProps { companyId: string; paymentsOnly?: boolean; }

export function StatementPage({ companyId, paymentsOnly = false }: StatementPageProps) {
  const { accounts } = useAccounts(companyId);
  const { categories } = useTransactionCategories(companyId);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const visibleAccounts = paymentsOnly ? accounts.filter(a => a.is_mirror && a.source === 'necta') : accounts;
  useEffect(() => {
    if (!paymentsOnly) return;
    const mirror = accounts.find(a => a.is_mirror && a.source === 'necta');
    setSelectedAccountId(mirror?.id ?? '');
  }, [companyId, paymentsOnly, accounts]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string>('');
  const [startDate, setStartDate] = useState('');
  const [syncingNecta, setSyncingNecta] = useState(false);
  const [endDate, setEndDate] = useState('');
  const [filterTagIds, setFilterTagIds] = useState<string[]>([]);
  const [selectedBatchEntry, setSelectedBatchEntry] = useState<StatementEntry | null>(null);
  const [selectedSettlementEntry, setSelectedSettlementEntry] = useState<StatementEntry | null>(null);
  const [agendaOpen, setAgendaOpen] = useState(false);
  useEffect(() => {
    setSelectedBatchEntry(null); setSelectedSettlementEntry(null); setAgendaOpen(false);
  }, [companyId, selectedAccountId]);

  // Atualiza o espelho da conta Necta (saldo e movimentações) sob demanda.
  const handleSyncNecta = async () => {
    if (!companyId) return;
    setSyncingNecta(true);
    try {
      await refetch(true);
      toast.success(`Conta ${paymentsBrandName()} atualizada`);
    } catch (error: any) {
      toast.error(`Não foi possível atualizar a Conta ${paymentsBrandName()}`, { description: error.message });
    } finally {
      setSyncingNecta(false);
    }
  };


  const { data: subcategories = [] } = useQuery({
    queryKey: ['subcategories', selectedCategoryId],
    queryFn: async () => {
      if (!selectedCategoryId) return [];
      const { data, error } = await supabase
        .from('transaction_subcategories')
        .select('id, name, category_id')
        .eq('category_id', selectedCategoryId)
        .order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCategoryId,
  });

  const hasValidFilter = !!selectedAccountId || !!selectedCategoryId || !!selectedSubcategoryId;

  const { entries, account, nectaBalance, nectaWarning, loading, totals, refetch } = useAccountStatement(
    selectedAccountId || null,
    startDate || undefined,
    endDate || undefined,
    selectedCategoryId || undefined,
    selectedSubcategoryId || undefined,
    companyId
  );

  // Resolve tag filter to a set of allowed ids (union of tx + transfer ids)
  const [allowedIds, setAllowedIds] = useState<Set<string> | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (filterTagIds.length === 0) { setAllowedIds(null); return; }
    Promise.all([
      findRecordIdsByTags('transaction', filterTagIds),
      findRecordIdsByTags('transfer', filterTagIds),
    ]).then(([t, tr]) => { if (!cancelled) setAllowedIds(new Set([...t, ...tr])); })
      .catch(() => { if (!cancelled) setAllowedIds(new Set()); });
    return () => { cancelled = true; };
  }, [filterTagIds.join(',')]);

  // Load tags for visible rows
  const [rowTags, setRowTags] = useState<Record<string, any[]>>({});
  useEffect(() => {
    let cancelled = false;
    const txIds = entries.filter(e => e.source !== 'necta' && (e.type === 'income' || e.type === 'expense')).map(e => e.id);
    const trIds = entries.filter(e => e.type === 'transfer_in' || e.type === 'transfer_out').map(e => e.id);
    Promise.all([
      txIds.length ? fetchTagsForRecords('transaction', txIds) : Promise.resolve({}),
      trIds.length ? fetchTagsForRecords('transfer', trIds) : Promise.resolve({}),
    ]).then(([a, b]) => { if (!cancelled) setRowTags({ ...a, ...b }); }).catch(() => {});
    return () => { cancelled = true; };
  }, [entries]);

  const visibleEntries = useMemo(() => {
    if (!allowedIds) return entries;
    return entries.filter(e => e.source === 'necta'
      ? e.tagIds?.some(id => filterTagIds.includes(id))
      : allowedIds.has(e.id));
  }, [entries, allowedIds, filterTagIds]);

  const formatCurrency = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
  const formatCurrencyPlain = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
  const getIcon = (type: string) => {
    if (type === 'income') return <TrendingUp className="w-4 h-4 text-green-600" />;
    if (type === 'expense') return <TrendingDown className="w-4 h-4 text-red-600" />;
    if (type === 'neutral') return <ArrowRightLeft className="w-4 h-4 text-muted-foreground" />;
    if (type === 'transfer_in') return <ArrowRightLeft className="w-4 h-4 text-blue-600" />;
    return <ArrowRightLeft className="w-4 h-4 text-orange-600" />;
  };

  const getEventBadge = (e: StatementEntry) => {
    if (!e.eventLabel) return null;
    if (e.eventKind === 'sales_batch') {
      return <Badge variant="secondary" className="bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300 text-[11px] font-medium">{e.eventLabel}</Badge>;
    }
    if (e.eventKind === 'bank_transfer') {
      return <Badge variant="secondary" className="bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 text-[11px] font-medium">{e.eventLabel}</Badge>;
    }
    if (e.eventKind === 'fee') {
      return <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-[11px] font-medium">{e.eventLabel}</Badge>;
    }
    return <Badge variant="outline" className="text-[11px] font-medium">{e.eventLabel}</Badge>;
  };

  const showAccountColumn = !selectedAccountId;
  const showBalanceColumn = !!selectedAccountId;

  const title = account
    ? `Movimentações - ${account.name}`
    : selectedCategoryId
      ? `Movimentações por Categoria`
      : 'Movimentações';

  const exportPDF = useCallback(() => {
    const doc = new jsPDF({ orientation: 'landscape' });
    const pageWidth = doc.internal.pageSize.getWidth();

    // Title
    doc.setFontSize(16);
    doc.text('Extrato Financeiro', 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(100);
    const subtitle = account ? `Conta: ${account.name}` : 'Todas as contas';
    const selectedCat = categories.find(c => c.id === selectedCategoryId);
    const selectedSub = subcategories.find((s: any) => s.id === selectedSubcategoryId);
    const catLabel = selectedCat ? `Categoria: ${selectedCat.name}${selectedSub ? ` / ${selectedSub.name}` : ''}` : '';
    const dateRange = startDate || endDate
      ? `Período: ${startDate ? new Date(startDate + 'T12:00:00').toLocaleDateString('pt-BR') : 'início'} a ${endDate ? new Date(endDate + 'T12:00:00').toLocaleDateString('pt-BR') : 'hoje'}`
      : '';
    doc.text([subtitle, catLabel, dateRange].filter(Boolean).join('  |  '), 14, 25);
    doc.setTextColor(0);

    // Table headers
    const headers: string[] = ['Data', 'Descrição'];
    if (showAccountColumn) headers.push('Conta');
    headers.push('Categoria', 'Valor');
    if (showBalanceColumn) headers.push('Saldo');

    // Table rows
    const rows = entries.map((e) => {
      const row: string[] = [
        parseLocalDate(e.date).toLocaleDateString('pt-BR'),
        e.description,
      ];
      if (showAccountColumn) row.push(e.accountName || '-');
      row.push(e.category ? `${e.category}${e.subcategory ? ` / ${e.subcategory}` : ''}` : e.relatedAccount || '-');
      if (e.eventKind === 'opening_balance') {
        row.push('-');
      } else {
        const sign = e.type === 'income' || e.type === 'transfer_in' ? '+' : '-';
        row.push(`${sign} ${formatCurrencyPlain(e.amount)}`);
      }
      if (showBalanceColumn) row.push(formatCurrencyPlain(e.balance));
      return row;
    });

    autoTable(doc, {
      startY: 30,
      head: [headers],
      body: rows,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' },
      columnStyles: {
        [headers.indexOf('Valor')]: { halign: 'right' },
        ...(showBalanceColumn ? { [headers.indexOf('Saldo')]: { halign: 'right' } } : {}),
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === headers.indexOf('Valor')) {
          const val = String(data.cell.raw);
          data.cell.styles.textColor = val.startsWith('+') ? [22, 163, 74] : [220, 38, 38];
        }
        if (data.section === 'body' && showBalanceColumn && data.column.index === headers.indexOf('Saldo')) {
          const val = String(data.cell.raw);
          data.cell.styles.textColor = val.includes('-') ? [220, 38, 38] : [22, 163, 74];
        }
      },
    });

    // Footer totals
    const finalY = (doc as any).lastAutoTable?.finalY || 200;
    const footerY = finalY + 10;
    doc.setFontSize(10);
    doc.setTextColor(22, 163, 74);
    doc.text(`Entradas: ${formatCurrencyPlain(totals.income)}`, 14, footerY);
    doc.setTextColor(220, 38, 38);
    doc.text(`Saídas: ${formatCurrencyPlain(totals.expense)}`, 100, footerY);
    const netColor = totals.net >= 0 ? [22, 163, 74] : [220, 38, 38];
    doc.setTextColor(netColor[0], netColor[1], netColor[2]);
    doc.text(`Resultado: ${formatCurrencyPlain(totals.net)}`, 186, footerY);

    doc.setTextColor(150);
    doc.setFontSize(7);
    doc.text(`Gerado em ${new Date().toLocaleString('pt-BR')}`, pageWidth - 14, doc.internal.pageSize.getHeight() - 8, { align: 'right' });

    doc.save(`extrato_${new Date().toISOString().slice(0, 10)}.pdf`);
  }, [entries, totals, account, showAccountColumn, showBalanceColumn, startDate, endDate]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Extrato</h1>
          <p className="text-muted-foreground">Filtre por conta ou categoria/subcategoria para visualizar movimentações</p>
        </div>
        {account?.is_mirror && (
          <Button variant="outline" onClick={() => setAgendaOpen(true)}>
            <CalendarDays className="w-4 h-4 mr-2" /> Agenda de recebíveis
          </Button>
        )}
        {account?.is_mirror && (
          <Button variant="outline" disabled={syncingNecta} onClick={handleSyncNecta} className="flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${syncingNecta ? 'animate-spin' : ''}`} /> Atualizar <PaymentsBrandName />
          </Button>
        )}
        {hasValidFilter && entries.length > 0 && !loading && (
          <Button variant="outline" onClick={exportPDF} className="flex items-center gap-2">
            <FileDown className="w-4 h-4" /> Exportar PDF
          </Button>
        )}
      </div>

      <Card><CardContent className="pt-4">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div>
            <Label>Conta {!selectedCategoryId && !selectedSubcategoryId ? '*' : ''}</Label>
            <Select value={selectedAccountId || 'all'} onValueChange={(v) => setSelectedAccountId(v === 'all' ? '' : v)}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {!paymentsOnly && <SelectItem value="all">Todas as contas</SelectItem>}
                {visibleAccounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    <AccountName account={a} />
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Categoria {!selectedAccountId ? '*' : ''}</Label>
            <Select value={selectedCategoryId || 'all'} onValueChange={(v) => { setSelectedCategoryId(v === 'all' ? '' : v); setSelectedSubcategoryId(''); }}>
              <SelectTrigger><SelectValue placeholder="Todas" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                      {c.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Subcategoria</Label>
            <Select value={selectedSubcategoryId || 'all'} onValueChange={(v) => setSelectedSubcategoryId(v === 'all' ? '' : v)} disabled={!selectedCategoryId}>
              <SelectTrigger><SelectValue placeholder="Todas" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as subcategorias</SelectItem>
                {subcategories.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Data Inicial</Label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
          <div><Label>Data Final</Label><Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div>
          <div className="md:col-span-3 lg:col-span-5">
            <Label>Tags</Label>
            <TagPicker companyId={companyId} value={filterTagIds} onChange={setFilterTagIds} iconOnly />
          </div>
        </div>
        {!hasValidFilter && (
          <p className="text-sm text-amber-600 mt-3">Selecione ao menos uma conta ou uma categoria para visualizar o extrato.</p>
        )}
      </CardContent></Card>

      {hasValidFilter && !loading && (
        <>
          {nectaWarning && (
            <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm text-amber-700 dark:text-amber-400">
              {nectaWarning}
            </div>
          )}
          {account?.is_mirror && nectaBalance ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Saldo Disponível</CardTitle></CardHeader>
                <CardContent>
                  <div className="text-xl font-bold text-primary">{formatCurrency(nectaBalance.available)}</div>
                  <p className="text-xs text-muted-foreground mt-0.5">Dinheiro em conta para saques/PIX</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Saldo Bloqueado</CardTitle></CardHeader>
                <CardContent>
                  <div className="text-xl font-bold text-muted-foreground">{formatCurrency(nectaBalance.blocked)}</div>
                  <p className="text-xs text-muted-foreground mt-0.5">Garantias / Reserva</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Agenda a Receber de Cartão</CardTitle></CardHeader>
                <CardContent>
                  <div className="text-xl font-bold text-sky-600">
                    {nectaBalance.anticipation_available !== null && nectaBalance.anticipation_available !== undefined
                      ? formatCurrency(nectaBalance.anticipation_available)
                      : formatCurrency(0)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">Recebíveis futuros consolidados</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Movimentação do Período</CardTitle></CardHeader>
                <CardContent>
                  <div className={`text-xl font-bold ${totals.net >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(totals.net)}</div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Entradas: {formatCurrency(totals.income)} · Saídas: {formatCurrency(totals.expense)}
                  </p>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Entradas</CardTitle></CardHeader><CardContent><div className="text-xl font-bold text-green-600">{formatCurrency(totals.income)}</div></CardContent></Card>
              <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Saídas</CardTitle></CardHeader><CardContent><div className="text-xl font-bold text-red-600">{formatCurrency(totals.expense)}</div></CardContent></Card>
              <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Resultado</CardTitle></CardHeader><CardContent><div className={`text-xl font-bold ${totals.net >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(totals.net)}</div></CardContent></Card>
            </div>
          )}
          <Card><CardHeader><CardTitle>{title}</CardTitle></CardHeader><CardContent>
            {visibleEntries.length === 0 ? <p className="text-muted-foreground text-center py-8">Nenhuma movimentação encontrada.</p> : (
              <Table><TableHeader><TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Descrição</TableHead>
                {showAccountColumn && <TableHead>Conta</TableHead>}
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                {showBalanceColumn && <TableHead className="text-right">Saldo</TableHead>}
              </TableRow></TableHeader>
                <TableBody>
                  {visibleEntries.map((e) => (
                    <TableRow key={e.id} className={e.eventKind === 'opening_balance' ? 'bg-muted/40 font-medium' : undefined}>
                      <TableCell className="whitespace-nowrap">
                        <div>{parseLocalDate(e.date).toLocaleDateString('pt-BR')}</div>
                        {e.time && <div className="text-xs text-muted-foreground">{e.time}</div>}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2">
                          {getIcon(e.type)}
                          {getEventBadge(e)}
                          <span>{e.description}</span>
                          {e.canExpandSales && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-xs text-sky-700 dark:text-sky-400 hover:bg-sky-100/60"
                              onClick={() => setSelectedBatchEntry(e)}
                            >
                              <Search className="w-3 h-3 mr-1" /> Ver vendas
                            </Button>
                          )}
                          {e.source === 'necta' && e.eventKind === 'bank_transfer' && (
                            <Button variant="ghost" size="sm" className="h-auto min-h-6 px-2 text-xs text-info whitespace-normal text-left" onClick={() => setSelectedSettlementEntry(e)}>
                              <Search className="w-3 h-3 mr-1 shrink-0" /> Ver composição do repasse
                            </Button>
                          )}
                        </div>
                        <TagBadges tags={rowTags[e.id]} className="mt-1 ml-6" />
                      </TableCell>
                      {showAccountColumn && <TableCell className="text-muted-foreground"><AccountName account={{ name: e.accountName }} /></TableCell>}
                      <TableCell className="text-muted-foreground">
                        {e.eventKind === 'opening_balance' ? (
                          '-'
                        ) : e.source === 'necta' ? (
                          <NectaCategoryCell
                            entryId={e.id}
                            companyId={companyId}
                            description={e.description}
                            categoryId={e.categoryId ?? null}
                            subcategoryId={e.subcategoryId ?? null}
                            tagIds={e.tagIds}
                            categorySource={e.categorySource}
                            categories={categories}
                            onSaved={refetch}
                          />
                        ) : (
                          e.category ? `${e.category}${e.subcategory ? ` / ${e.subcategory}` : ''}` : <AccountName account={{ name: e.relatedAccount }} />
                        )}
                      </TableCell>
                      <TableCell className={`text-right ${e.type === 'neutral' ? 'text-muted-foreground' : e.type === 'income' || e.type === 'transfer_in' ? 'text-green-600' : 'text-red-600'}`}>
                        {e.eventKind === 'opening_balance' ? '-' : `${e.type === 'neutral' ? '' : e.type === 'income' || e.type === 'transfer_in' ? '+' : '-'}${formatCurrency(e.amount)}`}
                      </TableCell>
                      {showBalanceColumn && <TableCell className={`text-right font-medium ${e.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(e.balance)}</TableCell>}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent></Card>
        </>
      )}
      {loading && <div className="flex items-center justify-center h-32"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}
      <NectaBatchSalesDrawer
        companyId={companyId}
        entry={selectedBatchEntry}
        onClose={() => setSelectedBatchEntry(null)}
      />
      <NectaSettlementDrawer key={`${companyId}:${selectedSettlementEntry?.id ?? 'none'}`} companyId={companyId} entry={selectedSettlementEntry} onClose={() => setSelectedSettlementEntry(null)} onAgenda={() => { setSelectedSettlementEntry(null); setAgendaOpen(true); }} />
      <NectaReceivablesDrawer key={companyId} companyId={companyId} open={agendaOpen} onClose={() => setAgendaOpen(false)} />
    </div>
  );
}

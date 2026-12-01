import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { StatementEntry } from '@/hooks/useAccountStatement';
import { NectaFinanceSale, NectaOrder, nectaDate, nectaMoney } from '@/lib/nectaFinance';
import { NectaSaleBreakdown } from './NectaSaleBreakdown';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, CalendarDays } from 'lucide-react';

interface CompositionResponse { orders: NectaOrder[]; sales: NectaFinanceSale[]; verified: boolean; matched_by_schedule?: boolean; warnings: string[]; total_cents: number | null; difference_cents: number | null }

export function NectaSettlementDrawer({ companyId, entry, onClose, onAgenda }: { companyId: string; entry: StatementEntry | null; onClose: () => void; onAgenda: () => void }) {
  const { user, loading: authLoading } = useAuth();
  const [saleId, setSaleId] = useState<string | null>(null);
  const query = useQuery<CompositionResponse>({
    queryKey: ['necta-settlement-composition', companyId, entry?.id, entry?.date],
    enabled: !!entry && !!user && !authLoading, staleTime: 60_000, retry: false,
    queryFn: async () => {
      if (!entry) throw new Error('Repasse não selecionado.');
      const { data, error } = await supabase.functions.invoke('necta-api', { body: { action: 'banking_settlement_composition', company_id: companyId, date: entry.date, ref_id: entry.id } });
      if (error || data?.error) throw new Error('Não foi possível consultar o romaneio na Pagando.net.');
      return data;
    },
  });
  const selectedSale = query.data?.sales.find(sale => sale.id === saleId);
  return <Sheet open={!!entry} onOpenChange={value => { if (!value) onClose(); }}>
    <SheetContent className="w-full sm:max-w-4xl overflow-y-auto">
      <SheetHeader><SheetTitle>Composição do repasse bancário</SheetTitle><SheetDescription>{entry && `${nectaDate(entry.date)} · Valor enviado ao domicílio bancário: ${nectaMoney(Math.round(entry.amount * 100))}`}</SheetDescription></SheetHeader>
      <div className="py-5 space-y-5">
        {query.isFetching ? <div role="status" className="flex gap-2 items-center justify-center py-12 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin" />Consultando romaneio e parcelas...</div> : query.error ? <div role="alert" className="space-y-3"><p className="text-destructive">{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Tentar novamente</Button></div> : query.data && <>
          <Badge variant="outline" className={query.data.verified ? 'text-success border-success' : query.data.matched_by_schedule ? 'text-info border-info' : 'text-warning border-warning'}>
            {query.data.verified ? 'Vínculo e total comprovados' : query.data.matched_by_schedule ? 'Composição conciliada por vencimento D+30' : 'Composição não comprovada'}
          </Badge>
          {query.data.warnings.map(warning => <p key={warning} className={`text-sm border-l-2 pl-3 ${query.data.matched_by_schedule ? 'text-muted-foreground border-info' : 'text-warning border-warning'}`}>{warning}</p>)}
          {query.data.orders.length > 0 && <>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-y py-4"><div><dt className="text-sm text-muted-foreground">Líquido das ordens retornadas</dt><dd className="font-bold text-xl">{nectaMoney(query.data.total_cents)}</dd></div><div><dt className="text-sm text-muted-foreground">Diferença para o repasse</dt><dd className="font-bold text-xl">{nectaMoney(query.data.difference_cents)}</dd></div></dl>
            <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Cliente / venda de origem</TableHead><TableHead>Parcela</TableHead><TableHead className="text-right">Bruto</TableHead><TableHead className="text-right">Taxas</TableHead><TableHead className="text-right">Líquido</TableHead><TableHead><span className="sr-only">Detalhar venda</span></TableHead></TableRow></TableHeader>
              <TableBody>{query.data.orders.map((order, index) => {
                const sale = query.data?.sales.find(item => item.id === order.sale_id);
                return <TableRow key={`${order.id}:${index}`}><TableCell><p className="font-medium min-w-36">{sale?.buyer_name ?? 'Cliente não informado'}</p><p className="text-xs text-muted-foreground">{sale ? nectaDate(sale.date) : ''} · {order.sale_id.slice(0, 8) || 'Venda não informada'}</p></TableCell><TableCell className="whitespace-nowrap">{order.installment_number === null ? 'Não informada' : `${order.installment_number}/${sale?.installments ?? '?'}`}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(order.gross_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(order.fee_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(order.net_cents)}</TableCell><TableCell>{sale && <Button variant="ghost" size="icon" aria-label={`Detalhar venda de ${sale.buyer_name}`} title="Detalhar venda" onClick={() => setSaleId(sale.id)}><Search className="w-4 h-4" /></Button>}</TableCell></TableRow>;
              })}</TableBody>
            </Table></div>
          </>}
          {selectedSale && <NectaSaleBreakdown sale={selectedSale} />}
        </>}
        <Button variant="outline" onClick={onAgenda}><CalendarDays className="w-4 h-4 mr-2" />Ver agenda de recebíveis</Button>
      </div>
    </SheetContent>
  </Sheet>;
}
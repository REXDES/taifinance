import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { StatementEntry } from '@/hooks/useAccountStatement';
import { parseLocalDate } from '@/lib/dateUtils';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, CreditCard, QrCode, FileText, Receipt } from 'lucide-react';
import { ReactNode } from 'react';
import { CalendarBatchAgenda, NectaCalendarAgendaContent } from './NectaCalendarAgendaContent';

interface BatchSaleItem {
  id: string;
  date: string;
  time: string | null;
  buyer_name: string;
  payment_method: string;
  card_brand: string | null;
  installments: number;
  installment_label: string;
  gross_amount: number;
  fee_amount: number;
  net_amount: number;
  status: string;
}

interface NectaBatchSalesDrawerProps {
  companyId: string;
  entry: StatementEntry | null;
  onClose: () => void;
  agenda?: CalendarBatchAgenda | null;
  children?: ReactNode;
}

const formatBRL = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const methodBadge = (method: string, brand: string | null) => {
  const m = method.toUpperCase();
  if (m.includes('PIX')) {
    return (
      <Badge variant="outline" className="gap-1 border-emerald-500/40 text-emerald-700 dark:text-emerald-400">
        <QrCode className="w-3 h-3" /> PIX
      </Badge>
    );
  }
  if (m.includes('BOLETO') || m.includes('BANK_SLIP')) {
    return (
      <Badge variant="outline" className="gap-1 border-amber-500/40 text-amber-700 dark:text-amber-400">
        <FileText className="w-3 h-3" /> Boleto
      </Badge>
    );
  }
  if (m.includes('CREDIT') || m.includes('DEBIT') || m.includes('CARD')) {
    const label = brand ? `${m.includes('DEBIT') ? 'Débito' : 'Crédito'} ${brand}` : m.includes('DEBIT') ? 'Débito' : 'Cartão';
    return (
      <Badge variant="outline" className="gap-1 border-sky-500/40 text-sky-700 dark:text-sky-400">
        <CreditCard className="w-3 h-3" /> {label}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="gap-1">
      <Receipt className="w-3 h-3" /> {method}
    </Badge>
  );
};

export function NectaBatchSalesDrawer({ companyId, entry, onClose, agenda, children }: NectaBatchSalesDrawerProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sales, setSales] = useState<BatchSaleItem[]>([]);
  const [totals, setTotals] = useState({ gross: 0, fee: 0, net: 0 });
  const [windowRange, setWindowRange] = useState<{ from: string; to: string } | null>(null);

  useEffect(() => {
    if (!entry || agenda) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSales([]);

    supabase.functions
      .invoke('necta-api', {
        body: {
          action: 'banking_statement_batch_sales',
          company_id: companyId,
          date: entry.date,
          amount: entry.amount,
          ref_id: entry.id,
        },
      })
      .then(({ data, error: fnErr }) => {
        if (cancelled) return;
        if (fnErr) throw fnErr;
        if (data?.error) throw new Error(data.error);
        setSales(data?.sales ?? []);
        setTotals({
          gross: Number(data?.total_gross ?? 0),
          fee: Number(data?.total_fee ?? 0),
          net: Number(data?.total_net ?? 0),
        });
        setWindowRange(data?.date_window ?? null);
      })
      .catch((err: any) => {
        if (!cancelled) setError(err?.message || 'Não foi possível carregar as vendas deste lote.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [companyId, entry?.id, entry?.date, agenda]);

  return (
    <Sheet open={!!entry || !!agenda} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent side="right" className={`w-full overflow-y-auto ${agenda ? 'sm:max-w-4xl' : 'sm:max-w-2xl'}`}>
        <SheetHeader className="pb-4 border-b">
          <SheetTitle>Composição do Lote de Vendas</SheetTitle>
          <SheetDescription>
            {agenda ? <span>{parseLocalDate(agenda.day.date).toLocaleDateString('pt-BR')} · Recebimento previsto · Pagando.net</span> : entry && (
              <span>
                {parseLocalDate(entry.date).toLocaleDateString('pt-BR')} · Crédito no extrato:{' '}
                <strong className="text-green-600">{formatBRL(entry.amount)}</strong>
              </span>
            )}
          </SheetDescription>
        </SheetHeader>

        <div className="py-4 space-y-4">
          {agenda ? <><NectaCalendarAgendaContent key={`${companyId}:${agenda.day.date}`} agenda={agenda} />{children}</> : <>
          {windowRange && !loading && (
            <p className="text-xs text-muted-foreground">
              Vendas aprovadas no ciclo de{' '}
              <strong>{parseLocalDate(windowRange.from).toLocaleDateString('pt-BR')}</strong> a{' '}
              <strong>{parseLocalDate(windowRange.to).toLocaleDateString('pt-BR')}</strong>.
            </p>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12 gap-2 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Buscando vendas do lote na Pagando.net...</span>
            </div>
          ) : error ? (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          ) : sales.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Nenhuma venda individual retornada pela Pagando.net para esta janela de liquidação.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Total Bruto</p>
                  <p className="text-sm font-semibold">{formatBRL(totals.gross)}</p>
                </div>
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Taxas Retidas</p>
                  <p className="text-sm font-semibold text-red-600">- {formatBRL(totals.fee)}</p>
                </div>
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Total Líquido ({sales.length})</p>
                  <p className="text-sm font-semibold text-green-600">{formatBRL(totals.net)}</p>
                </div>
              </div>

              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cliente / Pagador</TableHead>
                      <TableHead>Pagamento</TableHead>
                      <TableHead>Parcela</TableHead>
                      <TableHead className="text-right">Bruto</TableHead>
                      <TableHead className="text-right">Taxa</TableHead>
                      <TableHead className="text-right">Líquido</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sales.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell>
                          <div className="font-medium text-sm">{s.buyer_name}</div>
                          <div className="text-xs text-muted-foreground">
                            {s.date ? parseLocalDate(s.date).toLocaleDateString('pt-BR') : ''}
                            {s.time ? ` às ${s.time}` : ''}
                          </div>
                        </TableCell>
                        <TableCell>{methodBadge(s.payment_method, s.card_brand)}</TableCell>
                        <TableCell className="text-sm">{s.installment_label}</TableCell>
                        <TableCell className="text-right text-sm">{formatBRL(s.gross_amount)}</TableCell>
                        <TableCell className="text-right text-sm text-red-600">
                          {s.fee_amount > 0 ? `- ${formatBRL(s.fee_amount)}` : formatBRL(0)}
                        </TableCell>
                        <TableCell className="text-right text-sm font-semibold text-green-600">
                          {formatBRL(s.net_amount)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
          {children}
          </>}
        </div>
      </SheetContent>
    </Sheet>
  );
}
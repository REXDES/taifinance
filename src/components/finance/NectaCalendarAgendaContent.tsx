import { useState } from 'react';
import { NectaAgendaDay, NectaFinanceSale, nectaMoney, nectaDate } from '@/lib/nectaFinance';
import { NectaSaleBreakdown } from './NectaSaleBreakdown';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search } from 'lucide-react';

export interface CalendarBatchAgenda {
  day: NectaAgendaDay;
  sales: NectaFinanceSale[];
  warnings: string[];
}

export function NectaCalendarAgendaContent({ agenda }: { agenda: CalendarBatchAgenda }) {
  const [saleId, setSaleId] = useState<string | null>(null);
  const selectedSale = agenda.sales.find(sale => sale.id === saleId);
  return <div className="space-y-4">
    <dl className="border-y py-4"><dt className="text-sm text-muted-foreground">Agenda elegível do dia · sem desconto de antecipação</dt><dd className="text-xl font-semibold text-primary">{nectaMoney(agenda.day.gross_cents)}</dd></dl>
    {agenda.warnings.map(warning => <p key={warning} className="text-sm text-warning">{warning}</p>)}
    <p className="text-sm text-warning">A Pagando.net não vincula este total diário às vendas nesta consulta. Abaixo está o histórico de vendas consultado, não uma composição confirmada deste dia. Os detalhes mostram parcelas e saldo restante somente quando informados.</p>
    {!agenda.sales.length ? <p className="text-sm text-muted-foreground py-6">Nenhuma venda individual retornada pela Pagando.net.</p> : <div className="overflow-x-auto"><Table className="min-w-[800px]">
      <TableHeader><TableRow><TableHead>Cliente / venda</TableHead><TableHead>Pagamento</TableHead><TableHead>Parcelas da venda</TableHead><TableHead className="text-right">Bruto da venda</TableHead><TableHead className="text-right">Líquido da venda</TableHead><TableHead className="text-right">Ainda a receber</TableHead><TableHead><span className="sr-only">Detalhes</span></TableHead></TableRow></TableHeader>
      <TableBody>{agenda.sales.map(sale => <TableRow key={sale.id}>
        <TableCell><p className="font-medium min-w-36">{sale.buyer_name}</p><p className="text-xs text-muted-foreground">{nectaDate(sale.date)} · {sale.id.slice(0, 8)}</p></TableCell>
        <TableCell>{sale.card_brand || sale.payment_method}</TableCell><TableCell>{sale.installments}x</TableCell>
        <TableCell className="text-right whitespace-nowrap">{nectaMoney(sale.gross_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(sale.net_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(sale.remaining_cents)}</TableCell>
        <TableCell><Button variant="ghost" size="icon" aria-label={`Detalhar venda de ${sale.buyer_name}`} title="Detalhar venda" onClick={() => setSaleId(sale.id)}><Search className="h-4 w-4" /></Button></TableCell>
      </TableRow>)}</TableBody>
    </Table></div>}
    {selectedSale && <NectaSaleBreakdown sale={selectedSale} />}
  </div>;
}
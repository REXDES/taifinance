import { useState } from 'react';
import { NectaAgendaDay, NectaFinanceSale, nectaMoney, nectaDate } from '@/lib/nectaFinance';
import { NectaSaleBreakdown } from './NectaSaleBreakdown';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search } from 'lucide-react';
import { agendaInstallmentsForDay } from '@/lib/agendaInstallments';

export interface CalendarBatchAgenda {
  day: NectaAgendaDay;
  sales: NectaFinanceSale[];
  warnings: string[];
}

export function NectaCalendarAgendaContent({ agenda }: { agenda: CalendarBatchAgenda }) {
  const [saleId, setSaleId] = useState<string | null>(null);
  const installments = agendaInstallmentsForDay(agenda.sales, agenda.day.date);
  const selectedSale = agenda.sales.find(sale => sale.id === saleId);
  return <div className="space-y-4">
    <dl className="border-y py-4"><dt className="text-sm text-muted-foreground">Agenda elegível do dia · sem desconto de antecipação</dt><dd className="text-xl font-semibold text-primary">{nectaMoney(agenda.day.gross_cents)}</dd></dl>
    {agenda.warnings.map(warning => <p key={warning} className="text-sm text-warning">{warning}</p>)}
    <p className="text-sm text-warning">Parcelas deste dia: datas informadas pela Pagando.net quando disponíveis; as demais são previsões D+30, ajustadas apenas para finais de semana. Feriados, outros planos e ajustes podem alterar datas e valores. Previsão não comprova a composição do total diário.</p>
    {!installments.length ? <p className="text-sm text-muted-foreground py-6">Nenhuma parcela identificada ou prevista para este dia nas vendas consultadas. A agenda permanece válida; sua composição não foi informada.</p> : <div className="overflow-x-auto"><Table className="min-w-[800px]">
      <TableHeader><TableRow><TableHead>Cliente / venda</TableHead><TableHead>Parcela</TableHead><TableHead>Origem</TableHead><TableHead className="text-right">Bruto</TableHead><TableHead className="text-right">Taxa</TableHead><TableHead className="text-right">Líquido</TableHead><TableHead><span className="sr-only">Detalhes</span></TableHead></TableRow></TableHeader>
      <TableBody>{installments.map(({ sale, number, source, gross_cents, fee_cents, net_cents }) => <TableRow key={`${sale.id}:${number}`}>
        <TableCell><p className="font-medium min-w-36">{sale.buyer_name}</p><p className="text-xs text-muted-foreground">{nectaDate(sale.date)} · {sale.id.slice(0, 8)}</p></TableCell>
        <TableCell className="whitespace-nowrap">{number}/{sale.installments}</TableCell><TableCell>{source === 'provider' ? 'Pagando.net' : 'Previsão D+30'}</TableCell>
        <TableCell className="text-right whitespace-nowrap">{nectaMoney(gross_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(fee_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(net_cents)}</TableCell>
        <TableCell><Button variant="ghost" size="icon" aria-label={`Detalhar venda de ${sale.buyer_name}`} title="Detalhar venda" onClick={() => setSaleId(sale.id)}><Search className="h-4 w-4" /></Button></TableCell>
      </TableRow>)}</TableBody>
    </Table></div>}
    {installments.length > 0 && <p className="text-sm text-muted-foreground">Líquido das parcelas listadas: {nectaMoney(installments.every(item => item.net_cents !== null) ? installments.reduce((sum, item) => sum + (item.net_cents ?? 0), 0) : null)} · separado do total oficial da agenda, sem conciliação confirmada.</p>}
    {selectedSale && <NectaSaleBreakdown sale={selectedSale} />}
  </div>;
}
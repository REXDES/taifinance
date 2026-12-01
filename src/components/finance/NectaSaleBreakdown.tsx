import { NectaFinanceSale, nectaDate, nectaMoney } from '@/lib/nectaFinance';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

export function NectaSaleBreakdown({ sale }: { sale: NectaFinanceSale }) {
  return <section className="space-y-3 border-t pt-4">
    <div className="space-y-1">
      <h3 className="font-semibold break-words">{sale.buyer_name}</h3>
      <p className="text-sm text-muted-foreground">{nectaDate(sale.date)} · {sale.installments} parcela(s) · {sale.card_brand}</p>
      <p className="text-xs text-muted-foreground break-all">Venda: {sale.id}</p>
      {sale.external_id && <p className="text-xs text-muted-foreground break-all">Referência Pagando.net: {sale.external_id}</p>}
    </div>
    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
      <div><dt className="text-muted-foreground">Líquido da venda</dt><dd className="font-semibold">{nectaMoney(sale.net_cents)}</dd></div>
      <div><dt className="text-muted-foreground">Liquidado nos romaneios</dt><dd className="font-semibold text-success">{nectaMoney(sale.known_settled_cents)}</dd></div>
      <div><dt className="text-muted-foreground">Ainda a receber desta venda</dt><dd className="font-semibold">{nectaMoney(sale.remaining_cents)}</dd></div>
    </dl>
    {sale.remaining_cents === null && <p className="text-sm text-warning">A Pagando.net não informou o saldo restante por venda. Venda aprovada não comprova recebimento no banco.</p>}
    {sale.orders.length ? <div className="overflow-x-auto"><Table>
      <TableHeader><TableRow><TableHead>Liquidação</TableHead><TableHead>Parcela</TableHead><TableHead>Situação</TableHead><TableHead className="text-right">Líquido</TableHead></TableRow></TableHeader>
      <TableBody>{sale.orders.map((order, index) => <TableRow key={`${order.merchant_settlement_id}:${order.id}:${index}`}>
        <TableCell className="whitespace-nowrap">{nectaDate(order.date)}</TableCell>
        <TableCell>{order.installment_number === null ? 'Não informada' : `${order.installment_number}/${sale.installments}`}</TableCell>
        <TableCell><Badge variant="outline">{['paid', 'settled', 'completed', 'succeeded'].includes(order.status) ? 'Liquidada' : order.status || 'Não informada'}</Badge></TableCell>
        <TableCell className="text-right whitespace-nowrap">{nectaMoney(order.net_cents)}</TableCell>
      </TableRow>)}</TableBody>
    </Table></div> : <p className="text-sm text-muted-foreground">Nenhuma parcela vinculada a romaneio foi retornada para esta venda.</p>}
  </section>;
}
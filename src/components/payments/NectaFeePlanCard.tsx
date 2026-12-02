import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle2, Copy, FileText, Printer } from 'lucide-react';
import { toast } from 'sonner';

const pct = (v: number | null | undefined) =>
  v == null ? '—' : `${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

const BRAND_STYLES: Record<string, string> = {
  VISA: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  MASTERCARD: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800',
  ELO: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  AMEX: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800',
  CABAL: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  HIPERCARD: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
};

interface CreditRow {
  installment: number;
  rates: Record<string, number | null>;
}

export interface LiveFeePlan {
  id: string;
  name: string;
  table_code?: string | null;
  external_id?: string | null;
  description?: string | null;
  gateway_name?: string | null;
  marketplace_name?: string | null;
  settlement_days?: number | null;
  anticipation_label?: string | null;
  is_live?: boolean;
  company_id?: string | null;
  pix_fee?: number | null;
  bank_slip_fee?: number | null;
  debit_fee?: number | null;
  credit_fee?: number | null;
  credit_installment_fee?: number | null;
  anticipation_fee?: number | null;
  brands?: string[];
  debit_by_brand?: Record<string, { present: number | null; nonPresent: number | null }>;
  credit_present?: CreditRow[];
  credit_non_present?: CreditRow[];
}

function BrandTable({
  brands,
  rows,
  debitByBrand,
  channel,
}: {
  brands: string[];
  rows: CreditRow[];
  debitByBrand?: Record<string, { present: number | null; nonPresent: number | null }>;
  channel: 'present' | 'nonPresent';
}) {
  const hasDebit = brands.some((b) => debitByBrand?.[b]?.[channel] != null);
  if (!rows.length && !hasDebit) {
    return <p className="text-sm text-muted-foreground py-4">Nenhuma taxa configurada para este canal.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-md border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40">
            <TableHead className="w-24 font-semibold">PARCELA</TableHead>
            {brands.map((brand) => (
              <TableHead key={brand} className="min-w-[110px]">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${BRAND_STYLES[brand] ?? 'bg-muted text-foreground border-border'}`}>
                  {brand}
                </span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {hasDebit && (
            <TableRow className="bg-muted/20">
              <TableCell className="font-semibold">Débito</TableCell>
              {brands.map((brand) => (
                <TableCell key={brand} className="font-medium tabular-nums">
                  {pct(debitByBrand?.[brand]?.[channel])}
                </TableCell>
              ))}
            </TableRow>
          )}
          {rows.map((row) => (
            <TableRow key={row.installment}>
              <TableCell className="font-semibold">{row.installment}x</TableCell>
              {brands.map((brand) => (
                <TableCell key={brand} className="tabular-nums">
                  {pct(row.rates?.[brand])}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function NectaFeePlanCard({ plan }: { plan: LiveFeePlan }) {
  const hasMatrix = Boolean(plan.brands?.length && ((plan.credit_present?.length ?? 0) > 0 || (plan.credit_non_present?.length ?? 0) > 0));
  const defaultTab = (plan.credit_present?.length ?? 0) > 0 ? 'present' : 'nonPresent';
  const [tab, setTab] = useState<'present' | 'nonPresent'>(defaultTab);

  const copyTable = () => {
    const lines: string[] = [`${plan.name}${plan.table_code ? ` (${plan.table_code})` : ''}`];
    if (plan.pix_fee != null) lines.push(`PIX: ${pct(plan.pix_fee)}`);
    if (plan.bank_slip_fee != null) lines.push(`Boleto: ${pct(plan.bank_slip_fee)}`);
    if (hasMatrix && plan.brands) {
      const rows = tab === 'present' ? (plan.credit_present ?? []) : (plan.credit_non_present ?? []);
      lines.push(`\n${tab === 'present' ? 'TRANSAÇÃO PRESENCIAL' : 'TRANSAÇÃO ONLINE / NÃO PRESENCIAL'}`);
      lines.push(['PARCELA', ...plan.brands].join('\t'));
      for (const r of rows) {
        lines.push([`${r.installment}x`, ...plan.brands.map((b) => pct(r.rates?.[b]))].join('\t'));
      }
    }
    navigator.clipboard.writeText(lines.join('\n')).then(
      () => toast.success('Tabela de taxas copiada'),
      () => toast.error('Não foi possível copiar'),
    );
  };

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Plano de Taxas</p>
              <CardTitle className="text-lg">{plan.name}</CardTitle>
              {plan.table_code && <p className="text-xs font-mono text-muted-foreground">{plan.table_code}</p>}
              {plan.description && <CardDescription className="mt-1">{plan.description}</CardDescription>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {plan.is_live ? (
              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800 gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Sincronizado
              </Badge>
            ) : (
              plan.company_id == null && <Badge variant="outline">Padrão</Badge>
            )}
            <Button variant="outline" size="sm" onClick={copyTable}>
              <Copy className="h-3.5 w-3.5 mr-1.5" />
              Copiar
            </Button>
            <Button variant="outline" size="sm" className="print:hidden" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5 mr-1.5" />
              Imprimir
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {plan.gateway_name && <Badge variant="secondary">Gateway: {plan.gateway_name}</Badge>}
          {plan.marketplace_name && <Badge variant="secondary">Marketplace: {plan.marketplace_name}</Badge>}
          {plan.anticipation_label && <Badge variant="secondary">Antecipação: {plan.anticipation_label}</Badge>}
          {plan.settlement_days != null && <Badge variant="secondary">Liquidação: D+{plan.settlement_days}</Badge>}
          {plan.external_id && <Badge variant="outline" className="font-mono">ID externo: {plan.external_id}</Badge>}
          {plan.pix_fee != null && <Badge variant="outline">PIX: {pct(plan.pix_fee)}</Badge>}
          {plan.bank_slip_fee != null && <Badge variant="outline">Boleto: {pct(plan.bank_slip_fee)}</Badge>}
        </div>
      </CardHeader>

      <CardContent>
        {hasMatrix && plan.brands ? (
          <Tabs value={tab} onValueChange={(v) => setTab(v as 'present' | 'nonPresent')}>
            <TabsList className="mb-3">
              <TabsTrigger value="present">Transação Presencial</TabsTrigger>
              <TabsTrigger value="nonPresent">Transação Online / Link</TabsTrigger>
            </TabsList>
            <TabsContent value="present">
              <BrandTable brands={plan.brands} rows={plan.credit_present ?? []} debitByBrand={plan.debit_by_brand} channel="present" />
            </TabsContent>
            <TabsContent value="nonPresent">
              <BrandTable brands={plan.brands} rows={plan.credit_non_present ?? []} debitByBrand={plan.debit_by_brand} channel="nonPresent" />
            </TabsContent>
          </Tabs>
        ) : (
          <Table>
            <TableHeader>
              <TableRow><TableHead>Forma de recebimento</TableHead><TableHead className="text-right">Taxa</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {([
                ['PIX', plan.pix_fee],
                ['Boleto', plan.bank_slip_fee],
                ['Cartão de débito', plan.debit_fee],
                ['Cartão de crédito à vista', plan.credit_fee],
                ['Cartão de crédito parcelado', plan.credit_installment_fee],
                ['Antecipação', plan.anticipation_fee],
              ] as Array<[string, number | null | undefined]>).map(([label, val]) => (
                <TableRow key={label}><TableCell>{label}</TableCell><TableCell className="text-right font-medium">{pct(val)}</TableCell></TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { usePermissions } from '@/hooks/usePermissions';
import { DEFAULT_PAYMENTS_ACTIVITY_VIEW } from '@/lib/financeNavigation';
import { StatementPage } from '@/components/finance/StatementPage';
import { NectaMovementsPage } from './NectaMovementsPage';
import { NectaChargesPage } from './NectaChargesPage';

export function PaymentsActivityPage({ companyId, initialCreate = false, onCloseCreate }: {
  companyId: string; initialCreate?: boolean; onCloseCreate?: () => void;
}) {
  const { can } = usePermissions();
  const [createOpen, setCreateOpen] = useState(initialCreate);
  const canAnalytic = can('payments.movements');
  const canStatement = can('reports.statement');
  const [view, setView] = useState<string>(DEFAULT_PAYMENTS_ACTIVITY_VIEW);
  const activeView = (view === 'analytic' && !canAnalytic) || (view === 'consolidated' && !canStatement)
    ? (can('payments.charges') ? 'issued' : canStatement ? 'consolidated' : 'analytic') : view;
  const closeCreate = (open: boolean) => { setCreateOpen(open); if (!open) onCloseCreate?.(); };
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">Vendas & Recebimentos</h1>
      {can('payments.charges') && <Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4 mr-2" />Nova Cobrança / Venda</Button>}
    </div>
    <Tabs value={activeView} onValueChange={setView}>
      <TabsList className="flex h-auto flex-wrap w-fit">
        {canStatement && <TabsTrigger value="consolidated">Consolidado diário</TabsTrigger>}
        {canAnalytic && <TabsTrigger value="analytic">Analítico por venda</TabsTrigger>}
        {can('payments.charges') && <TabsTrigger value="issued">Cobranças emitidas</TabsTrigger>}
      </TabsList>
      {canStatement && <TabsContent value="consolidated"><StatementPage companyId={companyId} paymentsOnly /></TabsContent>}
      {canAnalytic && <TabsContent value="analytic"><NectaMovementsPage companyId={companyId} /></TabsContent>}
      {can('payments.charges') && <TabsContent value="issued"><NectaChargesPage companyId={companyId} /></TabsContent>}
    </Tabs>
    {can('payments.charges') && <NectaChargesPage companyId={companyId} dialogOnly externalOpen={createOpen} onExternalOpenChange={closeCreate} />}
  </div>;
}
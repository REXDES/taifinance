import { useAuth } from '@/contexts/AuthContext';
import { useShortcutCards } from '@/hooks/useShortcutUsage';
import { listSearchableScreens, type SearchAccessContext } from './globalSearchIndex';
import { ShortcutTiles } from './ShortcutTiles';
import { FinanceDashboard } from './FinanceDashboard';
import type { FinanceView } from '@/pages/Finance';

export function FinanceHome({ companyId, onNavigate, access }: {
  companyId: string;
  onNavigate: (view: FinanceView) => void;
  access: SearchAccessContext;
}) {
  const { user } = useAuth();
  const allowedViews = listSearchableScreens(access).map(screen => screen.view);
  const shortcuts = useShortcutCards(user?.id, companyId, allowedViews);
  if (access.financeEnabled !== false) {
    return <FinanceDashboard companyId={companyId} onNavigate={onNavigate} allowedShortcutViews={allowedViews} />;
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Início</h1>
      <ShortcutTiles shortcuts={shortcuts} onNavigate={onNavigate} />
    </div>
  );
}
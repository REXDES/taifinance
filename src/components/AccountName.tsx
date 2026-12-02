import { CreditCard } from 'lucide-react';
import { ModuleBrandMark } from '@/components/ModuleBrandMark';

interface Props {
  account?: { name?: string | null; source?: string; is_mirror?: boolean } | null;
  fallback?: string;
}

/** Provider account presentation; stored account names and IDs remain untouched. */
export function AccountName({ account, fallback = '-' }: Props) {
  if (!account) return <>{fallback}</>;
  const isPayments = account.source === 'necta' || account.is_mirror || /^Conta (Necta|Pagando\.net)$/i.test(account.name?.trim() ?? '');
  if (!isPayments) return <>{account.name || fallback}</>;
  return <span className="inline-flex min-w-0 items-center gap-1.5">Conta <ModuleBrandMark module="payments" fallbackIcon={<CreditCard className="h-4 w-4 shrink-0" />} /></span>;
}
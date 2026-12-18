import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      className="mb-5 flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs font-medium text-amber-700 dark:text-amber-300"
    >
      <WifiOff size={15} className="shrink-0" />
      <span>Offline mode — showing your cached library.</span>
    </div>
  );
}

import { TKey } from '../i18n';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  t: (k: TKey) => string;
}

export function OfflineIndicator({ t }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="offline-toast noprint" role="status">
      <span className="offline-dot" />
      {t('offlineMsg')}
    </div>
  );
}

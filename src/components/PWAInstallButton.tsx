import { Download } from 'lucide-react';
import { useState } from 'react';
import { TKey } from '../i18n';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  t: (k: TKey) => string;
  variant?: 'header' | 'card';
}

export function PWAInstallButton({ t, variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        className={variant === 'header' ? 'btn g hdr-install' : 'btn full'}
        onClick={handleClick}
        aria-label={t('installApp')}
      >
        <Download size={variant === 'header' ? 14 : 16} strokeWidth={2.2} />
        <span>{variant === 'header' ? t('installShort') : t('installApp')}</span>
      </button>

      {showGuide && (
        <div
          className="pwa-modal-backdrop noprint"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuide(false)}
        >
          <div className="pwa-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pwa-modal-head">
              <img src="/pwa-192x192.png" alt={t('app')} />
              <div>
                <h3>{t('installTitle')}</h3>
                <div className="mu">{t('installSub')}</div>
              </div>
            </div>

            {isIOS ? (
              <ol className="pwa-steps">
                <li>{t('iosStep1')}</li>
                <li>{t('iosStep2')}</li>
                <li>{t('iosStep3')}</li>
              </ol>
            ) : (
              <ol className="pwa-steps">
                <li>{t('andStep1')}</li>
                <li>{t('andStep2')}</li>
                <li>{t('andStep3')}</li>
              </ol>
            )}

            <button
              type="button"
              className="btn full mt-10px"
              onClick={() => setShowGuide(false)}
            >
              {t('close')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

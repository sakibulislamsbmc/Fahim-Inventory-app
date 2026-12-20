import { ChangeEvent, useState } from 'react';
import { TKey } from '../i18n';
import { AppData } from '../types';
import { resizeLogoToDataUrl } from '../utils';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsTabProps {
  t: (k: TKey) => string;
  shopNameRaw: string;
  logo: string;
  onShopNameChange: (name: string) => void;
  onLogoChange: (dataUrl: string) => void;
  onToggleLang: () => void;
  onDownloadBackup: () => void;
  onRestoreBackup: (data: Partial<AppData>) => void;
}

export function SettingsTab({
  t,
  shopNameRaw,
  logo,
  onShopNameChange,
  onLogoChange,
  onToggleLang,
  onDownloadBackup,
  onRestoreBackup,
}: SettingsTabProps) {
  const [notice, setNotice] = useState<{ text: string; isErr: boolean } | null>(null);

  const showNotice = (text: string, isErr = false) => {
    setNotice({ text, isErr });
    setTimeout(() => setNotice(null), 3500);
  };

  const handleLogoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeLogoToDataUrl(file);
      onLogoChange(dataUrl);
    } catch {
      showNotice(t('resErr'), true);
    } finally {
      e.target.value = '';
    }
  };

  const handleBackup = () => {
    onDownloadBackup();
    showNotice(t('bakDone'));
  };

  const handleRestore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<AppData>;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('invalid');
      }
      onRestoreBackup(parsed);
      showNotice(t('resDone'));
    } catch {
      showNotice(t('resErr'), true);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      <div className="card">
        <label className="app-label">{t('sh')}</label>
        <input
          className="app-input"
          value={shopNameRaw}
          onChange={(e) => onShopNameChange(e.target.value)}
        />

        <label className="app-label">{t('logo')}</label>
        {logo && <img className="set-logo-prev" src={logo} alt={t('logo')} />}
        <input
          className="app-input"
          type="file"
          accept="image/*"
          onChange={handleLogoFile}
        />
        {logo && (
          <button
            type="button"
            className="btn r mt-6px"
            onClick={() => onLogoChange('')}
          >
            ✕ {t('del')}
          </button>
        )}

        <button
          type="button"
          className="btn g full mt-10px"
          onClick={onToggleLang}
        >
          {t('lb')}
        </button>
      </div>

      <div className="card">
        <button type="button" className="btn full" onClick={handleBackup}>
          ⬇️ {t('bk')}
        </button>
        <label className="app-label">{t('rs')}</label>
        <input
          className="app-input"
          type="file"
          accept=".json,application/json"
          onChange={handleRestore}
        />
        {notice && (
          <div className={`notice ${notice.isErr ? 'err' : ''}`}>{notice.text}</div>
        )}
      </div>

      <PWAInstallButton t={t} variant="card" />
    </>
  );
}

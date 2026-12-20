import { useEffect, useMemo, useState } from 'react';
import { DailyTab } from './components/DailyTab';
import { ExpiryTab } from './components/ExpiryTab';
import { HomeTab } from './components/HomeTab';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PaperOverlay } from './components/PaperOverlay';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RemitTab } from './components/RemitTab';
import { SettingsTab } from './components/SettingsTab';
import { makeT } from './i18n';
import {
  AppData,
  DayRecord,
  ExpiryFilter,
  ExpiryItem,
  Lang,
  PaperMode,
  Preset,
  RemitMethod,
  RemitRecord,
  ShopConfig,
  Tab,
} from './types';
import { daysLeft, downloadJson, isoDate, LS, uid } from './utils';

function loadList<T>(key: string): T[] {
  try {
    const raw = LS.get(`k_${key}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function mergeById<T extends { id: string }>(current: T[], incoming: unknown): T[] {
  if (!Array.isArray(incoming)) return current;
  const map = new Map<string, T>();
  for (const item of current) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of incoming) {
    if (item && typeof item === 'object' && 'id' in item && typeof (item as T).id === 'string') {
      map.set((item as T).id, item as T);
    }
  }
  return Array.from(map.values());
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => (LS.get('lang') === 'en' ? 'en' : 'bn'));
  const [tab, setTab] = useState<Tab>('home');

  const [cfg, setCfg] = useState<ShopConfig[]>(() => loadList<ShopConfig>('cfg'));
  const [days, setDays] = useState<DayRecord[]>(() => loadList<DayRecord>('days'));
  const [items, setItems] = useState<ExpiryItem[]>(() => loadList<ExpiryItem>('items'));
  const [remits, setRemits] = useState<RemitRecord[]>(() => loadList<RemitRecord>('remits'));

  const [preset, setPreset] = useState<Preset>('mo');
  const [homeFrom, setHomeFrom] = useState<string>(() => {
    const now = new Date();
    return isoDate(new Date(now.getFullYear(), now.getMonth(), 1));
  });
  const [homeTo, setHomeTo] = useState<string>(() => isoDate(new Date()));

  const [activeDate, setActiveDate] = useState<string>(() => isoDate(new Date()));
  const [expiryFilter, setExpiryFilter] = useState<ExpiryFilter>('all');

  const [remitFrom, setRemitFrom] = useState<string>(() =>
    isoDate(new Date(Date.now() - 86_400_000 * 29)),
  );
  const [remitTo, setRemitTo] = useState<string>(() => isoDate(new Date()));

  const [paperMode, setPaperMode] = useState<PaperMode>(null);

  const t = useMemo(() => makeT(lang), [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    LS.set('lang', lang);
  }, [lang]);

  useEffect(() => {
    LS.set('k_cfg', JSON.stringify(cfg));
  }, [cfg]);

  useEffect(() => {
    LS.set('k_days', JSON.stringify(days));
  }, [days]);

  useEffect(() => {
    LS.set('k_items', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    LS.set('k_remits', JSON.stringify(remits));
  }, [remits]);

  const shopCfg = cfg.find((c) => c.id === 'shop');
  const shopNameRaw = shopCfg?.name || '';
  const shopName = shopNameRaw || t('app');
  const logo =
    shopCfg?.logo && shopCfg.logo.startsWith('data:image/') ? shopCfg.logo : '';

  const activeDay: DayRecord = useMemo(
    () =>
      days.find((d) => d.id === activeDate) || {
        id: activeDate,
        open: 0,
        cash: 0,
        shb: 0,
        ex: [],
      },
    [days, activeDate],
  );

  const upsertDay = (updater: (prev: DayRecord) => DayRecord) => {
    setDays((prev) => {
      const idx = prev.findIndex((d) => d.id === activeDate);
      const base: DayRecord =
        idx >= 0
          ? prev[idx]
          : { id: activeDate, open: 0, cash: 0, shb: 0, ex: [] };
      const next = updater(base);
      if (idx < 0) return [...prev, next];
      const copy = [...prev];
      copy[idx] = next;
      return copy;
    });
  };

  const handleUpdateShop = (patch: Partial<ShopConfig>) => {
    setCfg((prev) => {
      const existing = prev.find((c) => c.id === 'shop') || { id: 'shop' as const };
      const next: ShopConfig = { ...existing, ...patch, id: 'shop' };
      return [...prev.filter((c) => c.id !== 'shop'), next];
    });
  };

  const handlePreset = (p: Exclude<Preset, ''>) => {
    setPreset(p);
    const now = new Date();
    setHomeTo(isoDate(now));
    if (p === 'td') {
      setHomeFrom(isoDate(now));
    } else if (p === 'w7') {
      setHomeFrom(isoDate(new Date(Date.now() - 86_400_000 * 6)));
    } else if (p === 'mo') {
      setHomeFrom(isoDate(new Date(now.getFullYear(), now.getMonth(), 1)));
    } else {
      setHomeFrom(isoDate(new Date(now.getFullYear(), 0, 1)));
    }
  };

  const handleToggleLang = () => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'));

  const handleAddItem = (name: string, qty: string, date: string) => {
    setItems((prev) => [...prev, { id: uid(), name, qty, date }]);
  };

  const handleAddBulk = (entries: Array<{ name: string; qty: string; date: string }>) => {
    setItems((prev) => [
      ...prev,
      ...entries.map((entry) => ({ id: uid(), ...entry })),
    ]);
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddRemit = (entry: {
    who: string;
    acc: string;
    type: RemitMethod;
    sar: number;
    mr: number;
    br: number;
  }) => {
    const record: RemitRecord = {
      id: uid(),
      date: isoDate(new Date()),
      pin: '',
      paid: false,
      ...entry,
    };
    setRemits((prev) => [...prev, record]);
  };

  const handleConfirmPaid = (id: string, pin: string) => {
    setRemits((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, paid: true, pin, paidAt: isoDate(new Date()) } : r,
      ),
    );
  };

  const handleUnpay = (id: string) => {
    setRemits((prev) =>
      prev.map((r) => (r.id === id ? { ...r, paid: false, pin: '' } : r)),
    );
  };

  const handleDeleteRemit = (id: string) => {
    setRemits((prev) => prev.filter((r) => r.id !== id));
  };

  const handleDownloadBackup = () => {
    downloadJson(`dokan-backup-${isoDate(new Date())}.json`, {
      cfg,
      days,
      items,
      remits,
    });
  };

  const handleRestoreBackup = (data: Partial<AppData>) => {
    setCfg((prev) => mergeById(prev, data.cfg));
    setDays((prev) => mergeById(prev, data.days));
    setItems((prev) => mergeById(prev, data.items));
    setRemits((prev) => mergeById(prev, data.remits));
  };

  const renderAlert = () => {
    if (tab === 'home') return null;
    const urgent = items.filter((i) => daysLeft(i.date) <= 1);
    if (!urgent.length) return null;
    const expiredCount = urgent.filter((i) => daysLeft(i.date) < 0).length;
    const soonCount = urgent.length - expiredCount;
    return (
      <div className="alert">
        ⚠️ {t('warn')}:{' '}
        {expiredCount ? `${expiredCount} ${t('expd')}. ` : ''}
        {soonCount ? `${soonCount} — ${t('today')}/1 ${t('left')}` : ''}
      </div>
    );
  };

  const navItems: Array<[Tab, string, string]> = [
    ['home', '🏠', t('home')],
    ['day', '📒', t('day')],
    ['exp', '⏳', t('exp')],
    ['rem', '💸', t('rem')],
    ['set', '⚙️', t('set')],
  ];

  return (
    <>
      <header className="app-header noprint">
        <div>
          <b>
            {logo && <img className="hdr-logo" src={logo} alt={shopName} />}
            {shopName}
          </b>
          <small>{t('loc')}</small>
        </div>
        <div className="hdr-actions">
          <PWAInstallButton t={t} variant="header" />
          <button type="button" className="btn g hdr-lang" onClick={handleToggleLang}>
            {t('lb')}
          </button>
        </div>
      </header>

      <main className="app-main noprint">
        {renderAlert()}

        {tab === 'home' && (
          <HomeTab
            lang={lang}
            t={t}
            shopName={shopName}
            logo={logo}
            days={days}
            items={items}
            remits={remits}
            preset={preset}
            from={homeFrom}
            to={homeTo}
            onTab={setTab}
            onPreset={handlePreset}
            onFromChange={(val) => {
              setHomeFrom(val);
              setPreset('');
            }}
            onToChange={(val) => {
              setHomeTo(val);
              setPreset('');
            }}
            onOpenSummaryPdf={() => setPaperMode('sum')}
          />
        )}

        {tab === 'day' && (
          <DailyTab
            t={t}
            date={activeDate}
            record={activeDay}
            onDateChange={setActiveDate}
            onUpdateField={(field, val) =>
              upsertDay((d) => ({ ...d, [field]: val }))
            }
            onAddExpense={(nm, amt, fc) =>
              upsertDay((d) => ({ ...d, ex: [...d.ex, { nm, amt, fc }] }))
            }
            onDeleteExpense={(idx) =>
              upsertDay((d) => ({ ...d, ex: d.ex.filter((_, i) => i !== idx) }))
            }
            onOpenMemoPdf={() => setPaperMode('memo')}
          />
        )}

        {tab === 'exp' && (
          <ExpiryTab
            lang={lang}
            t={t}
            items={items}
            filter={expiryFilter}
            onFilterChange={setExpiryFilter}
            onAddItem={handleAddItem}
            onAddBulk={handleAddBulk}
            onDeleteItem={handleDeleteItem}
          />
        )}

        {tab === 'rem' && (
          <RemitTab
            t={t}
            remits={remits}
            from={remitFrom}
            to={remitTo}
            onFromChange={setRemitFrom}
            onToChange={setRemitTo}
            onAddRemit={handleAddRemit}
            onConfirmPaid={handleConfirmPaid}
            onUnpay={handleUnpay}
            onDeleteRemit={handleDeleteRemit}
            onOpenReportPdf={() => setPaperMode('rep')}
          />
        )}

        {tab === 'set' && (
          <SettingsTab
            t={t}
            shopNameRaw={shopNameRaw}
            logo={logo}
            onShopNameChange={(name) => handleUpdateShop({ name })}
            onLogoChange={(dataUrl) => handleUpdateShop({ logo: dataUrl })}
            onToggleLang={handleToggleLang}
            onDownloadBackup={handleDownloadBackup}
            onRestoreBackup={handleRestoreBackup}
          />
        )}
      </main>

      <nav className="app-nav noprint" aria-label="Main navigation">
        {navItems.map(([key, icon, label]) => (
          <button
            key={key}
            type="button"
            className={tab === key ? 'on' : ''}
            onClick={() => setTab(key)}
          >
            <span>{icon}</span>
            {label}
          </button>
        ))}
      </nav>

      <PaperOverlay
        mode={paperMode}
        t={t}
        shopName={shopName}
        logo={logo}
        days={days}
        remits={remits}
        homeFrom={homeFrom}
        homeTo={homeTo}
        activeDate={activeDate}
        activeDay={activeDay}
        remitFrom={remitFrom}
        remitTo={remitTo}
        onClose={() => setPaperMode(null)}
      />

      <OfflineIndicator t={t} />
    </>
  );
}

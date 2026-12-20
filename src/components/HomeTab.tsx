import { TKey } from '../i18n';
import { DayRecord, ExpiryItem, Lang, Preset, RemitRecord, Tab } from '../types';
import { computeSummary, daysLeft, fmtDisplayDate, fmtNum, isoDate } from '../utils';

interface HomeTabProps {
  lang: Lang;
  t: (k: TKey) => string;
  shopName: string;
  logo: string;
  days: DayRecord[];
  items: ExpiryItem[];
  remits: RemitRecord[];
  preset: Preset;
  from: string;
  to: string;
  onTab: (tab: Tab) => void;
  onPreset: (preset: Exclude<Preset, ''>) => void;
  onFromChange: (val: string) => void;
  onToChange: (val: string) => void;
  onOpenSummaryPdf: () => void;
}

export function HomeTab({
  lang,
  t,
  shopName,
  logo,
  days,
  items,
  remits,
  preset,
  from,
  to,
  onTab,
  onPreset,
  onFromChange,
  onToChange,
  onOpenSummaryPdf,
}: HomeTabProps) {
  const summary = computeSummary(days, remits, from, to);
  const tot = summary.cash + summary.shb;
  const rng =
    from === to
      ? fmtDisplayDate(from)
      : `${fmtDisplayDate(from)} → ${fmtDisplayDate(to)}`;

  const soonItems = [...items]
    .filter((i) => daysLeft(i.date) <= 7)
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .slice(0, 8);

  const salesOn = (ds: string) => {
    const rec = days.find((d) => d.id === ds);
    return rec ? (Number(rec.cash) || 0) + (Number(rec.shb) || 0) : 0;
  };
  const todaySales = salesOn(isoDate(new Date()));
  const yesterdaySales = salesOn(isoDate(new Date(Date.now() - 86_400_000)));

  const motivText =
    todaySales === 0
      ? lang === 'en'
        ? 'Start today’s entries 💪'
        : 'আজকের হিসাব এখনো লেখা হয়নি, শুরু করুন 💪'
      : yesterdaySales > 0 && todaySales >= yesterdaySales
        ? lang === 'en'
          ? `🎉 ৳${fmtNum(todaySales - yesterdaySales)} more than yesterday!`
          : `🎉 গতকালের চেয়ে ৳${fmtNum(todaySales - yesterdaySales)} বেশি বিক্রি, মাশাআল্লাহ!`
        : lang === 'en'
          ? `Today so far ৳${fmtNum(todaySales)}. Keep going 💪`
          : `আজ এ পর্যন্ত ৳${fmtNum(todaySales)} বিক্রি। চালিয়ে যান 💪`;

  const trendData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - 86_400_000 * (6 - i));
    const key = isoDate(d);
    return { dayNum: d.getDate(), key, val: salesOn(key) };
  });
  const maxTrend = Math.max(1, ...trendData.map((x) => x.val));

  const todayFormatted = new Date().toLocaleDateString(
    lang === 'bn' ? 'bn-BD' : 'en-GB',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  );

  const renderSoonPill = (item: ExpiryItem) => {
    const k = daysLeft(item.date);
    if (k < 0) return <span className="pill red">{t('expd')}</span>;
    if (k === 0) return <span className="pill red">{t('today')}</span>;
    return (
      <span className={`pill ${k <= 3 ? 'red' : 'amb'}`}>
        {k} {t('left')}
      </span>
    );
  };

  const presets: Array<[Exclude<Preset, ''>, string]> = [
    ['td', t('td')],
    ['w7', t('w7')],
    ['mo', t('mo')],
    ['yr', t('yr')],
  ];

  return (
    <>
      <div className="hero">
        {logo ? <img src={logo} alt={shopName} /> : <div className="lg">🏪</div>}
        <div className="nm">{shopName}</div>
        <div className="sb">{todayFormatted}</div>
      </div>

      <div className="mot">{motivText}</div>

      <div className="qa">
        <button type="button" onClick={() => onTab('day')}>
          <span>📒</span>
          {t('qaDay')}
        </button>
        <button type="button" onClick={() => onTab('exp')}>
          <span>⏳</span>
          {t('qaExp')}
        </button>
        <button type="button" onClick={() => onTab('rem')}>
          <span>💸</span>
          {t('qaRem')}
        </button>
      </div>

      <div className="card">
        <h3>⏳ {t('soon')}</h3>
        {soonItems.length > 0 ? (
          soonItems.map((item) => (
            <div className="li" key={item.id}>
              <div className="li-body">
                <b>{item.name}</b> <span className="mu">× {item.qty}</span>
              </div>
              {renderSoonPill(item)}
            </div>
          ))
        ) : (
          <div className="mu">{t('ok0')}</div>
        )}
      </div>

      <div className="card">
        <h3>{t('sm')}</h3>
        <div className="chips">
          {presets.map(([code, label]) => (
            <button
              key={code}
              type="button"
              className={preset === code ? 'on' : ''}
              onClick={() => onPreset(code)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="row">
          <div>
            <label className="app-label">{t('from')}</label>
            <input
              className="app-input"
              type="date"
              value={from}
              onChange={(e) => onFromChange(e.target.value)}
            />
          </div>
          <div>
            <label className="app-label">{t('to')}</label>
            <input
              className="app-input"
              type="date"
              value={to}
              onChange={(e) => onToChange(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <h3>
          📒 {t('sal')} <span className="mu">· {rng}</span>
        </h3>
        <div className="stat">
          <div>
            <span className="mu">{t('tot')}</span>
            <div className="big">{fmtNum(tot)}</div>
          </div>
          <div>
            <span className="mu">{t('expn')}</span>
            <div className="big">{fmtNum(summary.ex)}</div>
          </div>
          <div>
            <span className="mu">{t('cash')}</span>
            <div className="big">{fmtNum(summary.cash)}</div>
          </div>
          <div>
            <span className="mu">{t('shb')}</span>
            <div className="big">{fmtNum(summary.shb)}</div>
          </div>
          <div>
            <span className="mu">{t('net')}</span>
            <div className="big">{fmtNum(tot - summary.ex)}</div>
          </div>
          <div>
            <span className="mu">{t('dys')}</span>
            <div className="big">{summary.nd}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>📈 {t('last7')}</h3>
        <div className="trend-bars">
          {trendData.map((x) => (
            <div className="trend-col" key={x.key}>
              <div className="trend-val">{x.val ? fmtNum(x.val) : ''}</div>
              <div
                className="trend-bar"
                style={{ height: `${Math.round((x.val / maxTrend) * 70)}px` }}
              />
              <div className="trend-day">{x.dayNum}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>
          💸 {t('rsm')} <span className="mu">· {rng}</span>
        </h3>
        <div className="stat">
          <div>
            <span className="mu">{t('rsar')}</span>
            <div className="big">{fmtNum(summary.sar)}</div>
          </div>
          <div>
            <span className="mu">{t('rbd')}</span>
            <div className="big">৳{fmtNum(summary.bdt)}</div>
          </div>
          <div>
            <span className="mu">{t('pf')}</span>
            <div className="big tx-pr">৳{fmtNum(summary.pf)}</div>
          </div>
          <div>
            <span className="mu">{t('cnt')}</span>
            <div className="big">{summary.nr}</div>
            <span className="mu">
              {t('paid')}: {summary.pa} · {t('unp')}: {summary.nr - summary.pa}
            </span>
          </div>
        </div>
      </div>

      <button type="button" className="btn full" onClick={onOpenSummaryPdf}>
        🧾 {t('sm')} PDF
      </button>
    </>
  );
}

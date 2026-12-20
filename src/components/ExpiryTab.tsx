import { useState } from 'react';
import { TKey } from '../i18n';
import { ExpiryFilter, ExpiryItem, Lang } from '../types';
import { daysLeft, fmtDisplayDate, hoursLeft, parseDate } from '../utils';

interface ExpiryTabProps {
  lang: Lang;
  t: (k: TKey) => string;
  items: ExpiryItem[];
  filter: ExpiryFilter;
  onFilterChange: (f: ExpiryFilter) => void;
  onAddItem: (name: string, qty: string, date: string) => void;
  onAddBulk: (entries: Array<{ name: string; qty: string; date: string }>) => void;
  onDeleteItem: (id: string) => void;
}

const FILTER_OPTS: Array<{ key: ExpiryFilter; bnNum?: string; enNum?: string }> = [
  { key: 'all' },
  { key: 'x' },
  { key: '5', bnNum: '৫', enNum: '5' },
  { key: '7', bnNum: '৭', enNum: '7' },
  { key: '10', bnNum: '১০', enNum: '10' },
  { key: '15', bnNum: '১৫', enNum: '15' },
  { key: '30', bnNum: '৩০', enNum: '30' },
];

export function ExpiryTab({
  lang,
  t,
  items,
  filter,
  onFilterChange,
  onAddItem,
  onAddBulk,
  onDeleteItem,
}: ExpiryTabProps) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [date, setDate] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [bulkMsg, setBulkMsg] = useState<{ text: string; isErr: boolean } | null>(null);

  const filtered = [...items]
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .filter((i) => {
      if (filter === 'all') return true;
      if (filter === 'x') return daysLeft(i.date) < 0;
      return daysLeft(i.date) <= Number(filter);
    });

  const handleAdd = () => {
    const nm = name.trim();
    if (!nm || !date) return;
    onAddItem(nm, qty.trim() || '1', date);
    setName('');
    setQty('');
    setDate('');
  };

  const handleBulk = () => {
    const entries: Array<{ name: string; qty: string; date: string }> = [];
    for (const line of bulkText.split('\n')) {
      const parts = line.split(/[,،]/).map((s) => s.trim());
      if (parts.length < 3) continue;
      const parsed = parseDate(parts.slice(2).join('/')) || parseDate(parts[2]);
      if (parts[0] && parsed) {
        entries.push({ name: parts[0], qty: parts[1] || '1', date: parsed });
      }
    }
    if (entries.length > 0) {
      onAddBulk(entries);
      setBulkText('');
      setBulkMsg({ text: `${entries.length} ${t('bulkAdded')}`, isErr: false });
    } else {
      setBulkMsg({ text: t('bulkNone'), isErr: true });
    }
    setTimeout(() => setBulkMsg(null), 3500);
  };

  const renderBadge = (item: ExpiryItem) => {
    const k = daysLeft(item.date);
    if (k < 0) return <span className="pill red">{t('expd')}</span>;
    if (k === 0) {
      return (
        <span className="pill red">
          {t('today')} · {hoursLeft(item.date)} {t('hrs')}
        </span>
      );
    }
    const cls = k <= 5 ? 'red' : k <= 15 ? 'amb' : 'grn';
    return (
      <span className={`pill ${cls}`}>
        {k} {t('left')}
        {k === 1 ? ` · ${hoursLeft(item.date)} ${t('hrs')}` : ''}
      </span>
    );
  };

  return (
    <>
      <div className="chips">
        {FILTER_OPTS.map((opt) => {
          const label =
            opt.key === 'all'
              ? t('all')
              : opt.key === 'x'
                ? t('expd')
                : `${lang === 'en' ? opt.enNum : opt.bnNum} ${t('d')}`;
          return (
            <button
              key={opt.key}
              type="button"
              className={filter === opt.key ? 'on' : ''}
              onClick={() => onFilterChange(opt.key)}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="card">
        {filtered.length > 0 ? (
          filtered.map((item) => (
            <div className="li" key={item.id}>
              <div className="li-body">
                <b>{item.name}</b> <span className="mu">× {item.qty}</span>
                <div className="mu">{fmtDisplayDate(item.date)}</div>
              </div>
              <div className="li-actions">
                {renderBadge(item)}
                <button
                  type="button"
                  className="btn r"
                  aria-label={t('del')}
                  onClick={() => onDeleteItem(item.id)}
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="mu">{t('none')}</div>
        )}
      </div>

      <div className="card">
        <h3>{t('add')}</h3>
        <label className="app-label">{t('prod')}</label>
        <input
          className="app-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="row">
          <div>
            <label className="app-label">{t('qty')}</label>
            <input
              className="app-input"
              inputMode="numeric"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </div>
          <div>
            <label className="app-label">{t('ed')}</label>
            <input
              className="app-input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>
        <button type="button" className="btn full mt-10px" onClick={handleAdd}>
          + {t('add')}
        </button>
      </div>

      <div className="card">
        <h3>{t('bulk')}</h3>
        <textarea
          className="app-textarea"
          rows={5}
          placeholder={'দুধ, 12, 25/12/2026\nJuice, 6, 2027-01-10'}
          value={bulkText}
          onChange={(e) => setBulkText(e.target.value)}
        />
        <button type="button" className="btn full mt-8px" onClick={handleBulk}>
          📋 {t('imp')}
        </button>
        {bulkMsg && (
          <div className={`notice ${bulkMsg.isErr ? 'err' : ''}`}>{bulkMsg.text}</div>
        )}
      </div>
    </>
  );
}

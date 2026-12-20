import { useEffect, useState } from 'react';
import { TKey } from '../i18n';
import { DayRecord } from '../types';
import { fmtNum, normalizeDigits } from '../utils';

interface DailyTabProps {
  t: (k: TKey) => string;
  date: string;
  record: DayRecord;
  onDateChange: (val: string) => void;
  onUpdateField: (field: 'open' | 'cash' | 'shb', val: number) => void;
  onAddExpense: (nm: string, amt: number, fc: boolean) => void;
  onDeleteExpense: (index: number) => void;
  onOpenMemoPdf: () => void;
}

export function DailyTab({
  t,
  date,
  record,
  onDateChange,
  onUpdateField,
  onAddExpense,
  onDeleteExpense,
  onOpenMemoPdf,
}: DailyTabProps) {
  const [openStr, setOpenStr] = useState(record.open ? String(record.open) : '');
  const [cashStr, setCashStr] = useState(record.cash ? String(record.cash) : '');
  const [shbStr, setShbStr] = useState(record.shb ? String(record.shb) : '');

  const [expName, setExpName] = useState('');
  const [expAmt, setExpAmt] = useState('');
  const [fromCash, setFromCash] = useState(true);

  useEffect(() => {
    setOpenStr(record.open ? String(record.open) : '');
    setCashStr(record.cash ? String(record.cash) : '');
    setShbStr(record.shb ? String(record.shb) : '');
  }, [date, record.id]);

  const handleNumInput = (
    raw: string,
    setter: (v: string) => void,
    field: 'open' | 'cash' | 'shb',
  ) => {
    const cleaned = normalizeDigits(raw);
    setter(cleaned);
    onUpdateField(field, Number(cleaned) || 0);
  };

  const handleAdd = () => {
    const nm = expName.trim();
    const amt = Number(normalizeDigits(expAmt));
    if (!nm || !amt) return;
    onAddExpense(nm, amt, fromCash);
    setExpName('');
    setExpAmt('');
    setFromCash(true);
  };

  const cx = record.ex.filter((x) => x.fc).reduce((acc, x) => acc + Number(x.amt || 0), 0);
  const ox = record.ex.filter((x) => !x.fc).reduce((acc, x) => acc + Number(x.amt || 0), 0);
  const tot = (Number(record.cash) || 0) + (Number(record.shb) || 0);
  const expectedCash = (Number(record.open) || 0) + (Number(record.cash) || 0) - cx;

  return (
    <>
      <div className="card">
        <label className="app-label">{t('date')}</label>
        <input
          className="app-input"
          type="date"
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
        />
        <div className="row">
          <div>
            <label className="app-label">{t('open')}</label>
            <input
              className="app-input"
              type="number"
              inputMode="decimal"
              value={openStr}
              onChange={(e) => handleNumInput(e.target.value, setOpenStr, 'open')}
            />
          </div>
          <div>
            <label className="app-label">{t('cash')}</label>
            <input
              className="app-input"
              type="number"
              inputMode="decimal"
              value={cashStr}
              onChange={(e) => handleNumInput(e.target.value, setCashStr, 'cash')}
            />
          </div>
        </div>
        <label className="app-label">{t('shb')}</label>
        <input
          className="app-input"
          type="number"
          inputMode="decimal"
          value={shbStr}
          onChange={(e) => handleNumInput(e.target.value, setShbStr, 'shb')}
        />
      </div>

      <div className="card">
        <h3>{t('expn')}</h3>
        {record.ex.length > 0 ? (
          record.ex.map((x, idx) => (
            <div className="li" key={`${x.nm}-${idx}`}>
              <div className="li-body">
                {x.nm}{' '}
                {x.fc && <span className="pill gry">{t('fc')}</span>}
                <div className="mu">{fmtNum(x.amt)}</div>
              </div>
              <button
                type="button"
                className="btn r"
                aria-label={t('del')}
                onClick={() => onDeleteExpense(idx)}
              >
                ✕
              </button>
            </div>
          ))
        ) : (
          <div className="mu">{t('none')}</div>
        )}

        <div className="row mt-10px">
          <input
            className="app-input"
            placeholder={t('nm')}
            value={expName}
            onChange={(e) => setExpName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          />
          <input
            className="app-input"
            type="number"
            inputMode="decimal"
            placeholder={t('amt')}
            value={expAmt}
            onChange={(e) => setExpAmt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          />
        </div>

        <label className="app-check-label">
          <input
            type="checkbox"
            checked={fromCash}
            onChange={(e) => setFromCash(e.target.checked)}
          />
          {t('fc')}
        </label>

        <button type="button" className="btn full mt-6px" onClick={handleAdd}>
          + {t('add')}
        </button>
      </div>

      <div className="card">
        <div className="stat">
          <div>
            <span className="mu">{t('tot')}</span>
            <div className="big">{fmtNum(tot)}</div>
          </div>
          <div>
            <span className="mu">{t('cexp')}</span>
            <div className="big">{fmtNum(cx)}</div>
          </div>
          <div>
            <span className="mu">{t('oexp')}</span>
            <div className="big">{fmtNum(ox)}</div>
          </div>
          <div>
            <span className="mu">{t('exc')}</span>
            <div className="big tx-pr">{fmtNum(expectedCash)}</div>
          </div>
        </div>
        <button type="button" className="btn full mt-10px" onClick={onOpenMemoPdf}>
          🧾 {t('memo')}
        </button>
      </div>
    </>
  );
}

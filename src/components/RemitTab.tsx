import { useState } from 'react';
import { TKey } from '../i18n';
import { RemitMethod, RemitRecord } from '../types';
import { calcRemit, fmtNum, LS, normalizeDigits } from '../utils';

interface RemitTabProps {
  t: (k: TKey) => string;
  remits: RemitRecord[];
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  onAddRemit: (entry: {
    who: string;
    acc: string;
    type: RemitMethod;
    sar: number;
    mr: number;
    br: number;
  }) => void;
  onConfirmPaid: (id: string, pin: string) => void;
  onUnpay: (id: string) => void;
  onDeleteRemit: (id: string) => void;
  onOpenReportPdf: () => void;
}

export function RemitTab({
  t,
  remits,
  from,
  to,
  onFromChange,
  onToChange,
  onAddRemit,
  onConfirmPaid,
  onUnpay,
  onDeleteRemit,
  onOpenReportPdf,
}: RemitTabProps) {
  const [who, setWho] = useState('');
  const [type, setType] = useState<RemitMethod>('bKash');
  const [acc, setAcc] = useState('');
  const [sar, setSar] = useState('');
  const [mr, setMr] = useState(() => LS.get('mr') || '');
  const [br, setBr] = useState(() => LS.get('br') || '');

  const [payId, setPayId] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const sarNum = Number(normalizeDigits(sar)) || 0;
  const mrNum = Number(normalizeDigits(mr)) || 0;
  const brNum = Number(normalizeDigits(br)) || 0;
  const preview = calcRemit({ sar: sarNum, mr: mrNum, br: brNum });

  const handleAdd = () => {
    const w = who.trim();
    const a = acc.trim();
    if (!(w || a) || !sarNum || !brNum) return;
    LS.set('mr', String(mrNum));
    LS.set('br', String(brNum));
    onAddRemit({ who: w, acc: a, type, sar: sarNum, mr: mrNum, br: brNum });
    setWho('');
    setAcc('');
    setSar('');
  };

  const handleConfirm = (id: string) => {
    const p = normalizeDigits(pinInput.trim());
    if (!/^\d{4}$/.test(p)) {
      setPinError(true);
      return;
    }
    onConfirmPaid(id, p);
    setPayId(null);
    setPinInput('');
    setPinError(false);
  };

  const sorted = [...remits].sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <>
      <div className="card">
        <h3>{t('rem')}</h3>
        <div className="row">
          <div>
            <label className="app-label">{t('nameOnly')}</label>
            <input
              className="app-input"
              value={who}
              onChange={(e) => setWho(e.target.value)}
            />
          </div>
          <div>
            <label className="app-label">{t('typ')}</label>
            <select
              className="app-select"
              value={type}
              onChange={(e) => setType(e.target.value as RemitMethod)}
            >
              <option value="bKash">bKash</option>
              <option value="Nagad">Nagad</option>
              <option value="Bank">Bank</option>
              <option value="Rocket">Rocket</option>
            </select>
          </div>
        </div>

        <label className="app-label">{t('accLabel')}</label>
        <input
          className="app-input"
          inputMode="numeric"
          placeholder="01XXXXXXXXX"
          value={acc}
          onChange={(e) => setAcc(e.target.value)}
        />

        <div className="row">
          <div>
            <label className="app-label">{t('sar')}</label>
            <input
              className="app-input"
              type="number"
              inputMode="decimal"
              value={sar}
              onChange={(e) => setSar(e.target.value)}
            />
          </div>
        </div>

        <div className="row">
          <div>
            <label className="app-label">{t('mr')}</label>
            <input
              className="app-input"
              type="number"
              inputMode="decimal"
              value={mr}
              onChange={(e) => setMr(e.target.value)}
            />
          </div>
          <div>
            <label className="app-label">{t('br')}</label>
            <input
              className="app-input"
              type="number"
              inputMode="decimal"
              value={br}
              onChange={(e) => setBr(e.target.value)}
            />
          </div>
        </div>

        <div className="mot mt-10px">
          {t('bdt')}: <b>৳{fmtNum(preview.b)}</b> · {t('pf')}: ৳{fmtNum(preview.pf)}
        </div>

        <button type="button" className="btn full mt-10px" onClick={handleAdd}>
          + {t('add')}
        </button>
      </div>

      <div className="card">
        {sorted.length > 0 ? (
          sorted.map((r) => {
            const c = calcRemit(r);
            return (
              <div className="li" key={r.id}>
                <div className="li-body">
                  <div>
                    <b>{r.who || r.acc}</b>{' '}
                    <span className="pill gry">{r.type}</span>{' '}
                    {r.paid ? (
                      <span className="pill grn">
                        ✅ {t('sent')}
                        {r.pin ? ` · ${t('pinl')} ••${r.pin}` : ''}
                      </span>
                    ) : (
                      <span className="pill amb">{t('unp')}</span>
                    )}
                  </div>
                  <div className="mu">
                    {r.acc ? `📱 ${r.acc} · ` : ''}
                    {r.date} · {fmtNum(r.sar)} SAR → {t('bdt')}: <b>৳{fmtNum(c.b)}</b> ·{' '}
                    {t('pf')} ৳{fmtNum(c.pf)}
                  </div>
                  {payId === r.id && !r.paid && (
                    <div className="row mt-6px">
                      <input
                        className={`app-input ${pinError ? 'err' : ''}`}
                        maxLength={4}
                        inputMode="numeric"
                        placeholder={t('pin')}
                        value={pinInput}
                        onChange={(e) => {
                          setPinInput(e.target.value);
                          setPinError(false);
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && handleConfirm(r.id)}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="btn"
                        onClick={() => handleConfirm(r.id)}
                      >
                        ✔ {t('conf')}
                      </button>
                    </div>
                  )}
                </div>
                <div className="li-actions">
                  {r.paid ? (
                    <button
                      type="button"
                      className="btn g sm"
                      onClick={() => onUnpay(r.id)}
                    >
                      ↩
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() => {
                        setPayId(r.id);
                        setPinInput('');
                        setPinError(false);
                      }}
                    >
                      ✔ {t('sendq')}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn r"
                    aria-label={t('del')}
                    onClick={() => onDeleteRemit(r.id)}
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="mu">{t('none')}</div>
        )}
      </div>

      <div className="card">
        <h3>{t('rep')}</h3>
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
        <button type="button" className="btn full mt-10px" onClick={onOpenReportPdf}>
          📄 {t('rep')}
        </button>
      </div>
    </>
  );
}

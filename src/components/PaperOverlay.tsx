import { useEffect } from 'react';
import { TKey } from '../i18n';
import { DayRecord, PaperMode, RemitRecord } from '../types';
import { calcRemit, computeSummary, fmtNum } from '../utils';

interface PaperOverlayProps {
  mode: PaperMode;
  t: (k: TKey) => string;
  shopName: string;
  logo: string;
  days: DayRecord[];
  remits: RemitRecord[];
  homeFrom: string;
  homeTo: string;
  activeDate: string;
  activeDay: DayRecord;
  remitFrom: string;
  remitTo: string;
  onClose: () => void;
}

export function PaperOverlay({
  mode,
  t,
  shopName,
  logo,
  days,
  remits,
  homeFrom,
  homeTo,
  activeDate,
  activeDay,
  remitFrom,
  remitTo,
  onClose,
}: PaperOverlayProps) {
  useEffect(() => {
    if (mode) {
      window.scrollTo(0, 0);
    }
  }, [mode]);

  if (!mode) return null;

  const renderHeader = (title: string, subtitle: string) => (
    <div className="paper-head">
      <div className="paper-brand">
        {logo && <img className="paper-logo" src={logo} alt={shopName} />}
        <div>
          <h2>{shopName}</h2>
          <div className="paper-sub">{subtitle}</div>
        </div>
      </div>
      <div className="paper-title">{title}</div>
    </div>
  );

  const renderSignatures = () => (
    <div className="sig">
      <div>{t('sg1')}</div>
      <div>{t('sg2')}</div>
    </div>
  );

  const renderContent = () => {
    if (mode === 'sum') {
      const s = computeSummary(days, remits, homeFrom, homeTo);
      const tot = s.cash + s.shb;
      return (
        <>
          {renderHeader(t('sm'), `${homeFrom} → ${homeTo}`)}
          <table>
            <thead>
              <tr>
                <th>{t('sal')}</th>
                <th className="num">{t('amt')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{t('cash')}</td>
                <td className="num">{fmtNum(s.cash)}</td>
              </tr>
              <tr>
                <td>{t('shb')}</td>
                <td className="num">{fmtNum(s.shb)}</td>
              </tr>
              <tr className="tr">
                <td>{t('tot')}</td>
                <td className="num">{fmtNum(tot)}</td>
              </tr>
              <tr>
                <td>{t('expn')}</td>
                <td className="num">{fmtNum(s.ex)}</td>
              </tr>
              <tr className="tr">
                <td>{t('net')}</td>
                <td className="num">{fmtNum(tot - s.ex)}</td>
              </tr>
            </tbody>
          </table>
          <table>
            <thead>
              <tr>
                <th>{t('rsm')}</th>
                <th className="num" />
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{t('rsar')}</td>
                <td className="num">{fmtNum(s.sar)}</td>
              </tr>
              <tr>
                <td>{t('rbd')}</td>
                <td className="num">৳{fmtNum(s.bdt)}</td>
              </tr>
              <tr className="tr">
                <td>{t('pf')}</td>
                <td className="num">৳{fmtNum(s.pf)}</td>
              </tr>
              <tr>
                <td>
                  {t('cnt')} ({t('paid')})
                </td>
                <td className="num">
                  {s.nr} ({s.pa})
                </td>
              </tr>
            </tbody>
          </table>
          {renderSignatures()}
        </>
      );
    }

    if (mode === 'memo') {
      const cx = activeDay.ex
        .filter((x) => x.fc)
        .reduce((acc, x) => acc + Number(x.amt || 0), 0);
      const tot = (Number(activeDay.cash) || 0) + (Number(activeDay.shb) || 0);
      const expected = (Number(activeDay.open) || 0) + (Number(activeDay.cash) || 0) - cx;
      return (
        <>
          {renderHeader(t('memo'), `${t('date')}: ${activeDate}`)}
          <table>
            <thead>
              <tr>
                <th>{t('nm')}</th>
                <th className="num">{t('amt')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{t('open')}</td>
                <td className="num">{fmtNum(activeDay.open)}</td>
              </tr>
              <tr>
                <td>{t('cash')}</td>
                <td className="num">{fmtNum(activeDay.cash)}</td>
              </tr>
              <tr>
                <td>{t('shb')}</td>
                <td className="num">{fmtNum(activeDay.shb)}</td>
              </tr>
              <tr className="tr">
                <td>{t('tot')}</td>
                <td className="num">{fmtNum(tot)}</td>
              </tr>
            </tbody>
          </table>
          <table>
            <thead>
              <tr>
                <th>{t('expn')}</th>
                <th className="num">{t('amt')}</th>
              </tr>
            </thead>
            <tbody>
              {activeDay.ex.length > 0 ? (
                activeDay.ex.map((x, idx) => (
                  <tr key={`${x.nm}-${idx}`}>
                    <td>
                      {x.nm}
                      {x.fc ? ` (${t('fc')})` : ''}
                    </td>
                    <td className="num">{fmtNum(x.amt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={2}>{t('none')}</td>
                </tr>
              )}
              <tr className="tr">
                <td>{t('cexp')}</td>
                <td className="num">{fmtNum(cx)}</td>
              </tr>
              <tr className="tr">
                <td>{t('exc')}</td>
                <td className="num">{fmtNum(expected)}</td>
              </tr>
            </tbody>
          </table>
          {renderSignatures()}
        </>
      );
    }

    const list = remits
      .filter((r) => r.date >= remitFrom && r.date <= remitTo)
      .sort((a, b) => (a.date < b.date ? -1 : 1));
    let totalSar = 0;
    let totalBdt = 0;
    let totalPf = 0;
    let paidCount = 0;
    for (const r of list) {
      const c = calcRemit(r);
      totalSar += Number(r.sar) || 0;
      totalBdt += c.b;
      totalPf += c.pf;
      if (r.paid) paidCount += 1;
    }

    return (
      <>
        {renderHeader(`${t('rem')} ${t('rep')}`, `${remitFrom} → ${remitTo}`)}
        <table>
          <thead>
            <tr>
              <th>{t('date')}</th>
              <th>{t('who')}</th>
              <th>{t('typ')}</th>
              <th className="num">SAR</th>
              <th className="num">৳</th>
              <th className="num">{t('pf')}</th>
              <th>✓</th>
            </tr>
          </thead>
          <tbody>
            {list.length > 0 ? (
              list.map((r) => {
                const c = calcRemit(r);
                return (
                  <tr key={r.id}>
                    <td>{r.date}</td>
                    <td>
                      {r.who}
                      {r.acc ? (
                        <>
                          <br />
                          {r.acc}
                        </>
                      ) : null}
                    </td>
                    <td>
                      {r.type}
                      {r.pin ? ` ••${r.pin}` : ''}
                    </td>
                    <td className="num">{fmtNum(r.sar)}</td>
                    <td className="num">{fmtNum(c.b)}</td>
                    <td className="num">{fmtNum(c.pf)}</td>
                    <td>{r.paid ? '✔' : '–'}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7}>{t('none')}</td>
              </tr>
            )}
            <tr className="tr">
              <td colSpan={3}>
                {t('cnt')}: {list.length} ({t('paid')}: {paidCount})
              </td>
              <td className="num">{fmtNum(totalSar)}</td>
              <td className="num">{fmtNum(totalBdt)}</td>
              <td className="num">{fmtNum(totalPf)}</td>
              <td />
            </tr>
          </tbody>
        </table>
        {renderSignatures()}
      </>
    );
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <div className="overlay-bar noprint">
        <button type="button" className="btn" onClick={onClose}>
          ← {t('close')}
        </button>
        <button type="button" className="btn g" onClick={() => window.print()}>
          🖨️ {t('printBtn')}
        </button>
        <span className="mu">{t('pdfh')}</span>
      </div>
      <div className="paper">{renderContent()}</div>
    </div>
  );
}

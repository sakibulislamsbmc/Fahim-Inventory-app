import { DayRecord, RemitRecord } from './types';

export const LS = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // ignore storage quota errors
    }
  },
};

export function isoDate(d: Date = new Date()): string {
  const offset = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
}

export function fmtDisplayDate(ds: string): string {
  return ds.split('-').reverse().join('/');
}

export function fmtNum(x: number | string | undefined | null): string {
  return (Number(x) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function normalizeDigits(s: string): string {
  return String(s).replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c)));
}

export function parseDate(raw: string): string | null {
  const s = normalizeDigits(String(raw).trim());
  const tokens = s.split(/[/\-.\s]+/);
  const parts = tokens.map(Number);
  if (parts.length < 3 || parts.some(Number.isNaN)) return null;
  let [a, b, c] = parts;
  if (tokens[0].length === 4) {
    [a, b, c] = [parts[2], parts[1], parts[0]];
  }
  if (c < 100) c += 2000;
  const d = new Date(c, b - 1, a);
  return d.getMonth() === b - 1 ? isoDate(d) : null;
}

export function daysLeft(ds: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${ds}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function hoursLeft(ds: string): number {
  const target = new Date(`${ds}T23:59:00`);
  return Math.max(0, Math.floor((target.getTime() - Date.now()) / 3_600_000));
}

export function calcRemit(r: Pick<RemitRecord, 'sar' | 'mr' | 'br'>) {
  const b = r.sar * r.br;
  const m = r.sar * r.mr;
  return { b, pf: m - b };
}

export function computeSummary(
  days: DayRecord[],
  remits: RemitRecord[],
  from: string,
  to: string,
) {
  const filteredDays = days.filter((x) => x.id >= from && x.id <= to);
  let cash = 0;
  let shb = 0;
  let ex = 0;
  let cx = 0;
  for (const x of filteredDays) {
    cash += Number(x.cash) || 0;
    shb += Number(x.shb) || 0;
    for (const y of x.ex || []) {
      ex += Number(y.amt) || 0;
      if (y.fc) cx += Number(y.amt) || 0;
    }
  }

  const filteredRemits = remits.filter((x) => x.date >= from && x.date <= to);
  let sar = 0;
  let bdt = 0;
  let pf = 0;
  let pa = 0;
  for (const x of filteredRemits) {
    const c = calcRemit(x);
    sar += Number(x.sar) || 0;
    bdt += c.b;
    pf += c.pf;
    if (x.paid) pa += 1;
  }

  return {
    nd: filteredDays.length,
    cash,
    shb,
    ex,
    cx,
    nr: filteredRemits.length,
    sar,
    bdt,
    pf,
    pa,
  };
}

export function resizeLogoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('read_error'));
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => reject(new Error('image_error'));
      im.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 160;
        canvas.height = 160;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('canvas_error'));
          return;
        }
        const m = Math.min(im.width, im.height);
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, 160, 160);
        ctx.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, 160, 160);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      im.src = String(fr.result || '');
    };
    fr.readAsDataURL(file);
  });
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

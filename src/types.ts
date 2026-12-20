export type Lang = 'bn' | 'en';
export type Tab = 'home' | 'day' | 'exp' | 'rem' | 'set';
export type Preset = 'td' | 'w7' | 'mo' | 'yr' | '';
export type ExpiryFilter = 'all' | 'x' | '5' | '7' | '10' | '15' | '30';
export type RemitMethod = 'bKash' | 'Nagad' | 'Bank' | 'Rocket';
export type PaperMode = 'sum' | 'memo' | 'rep' | null;

export interface ShopConfig {
  id: 'shop';
  name?: string;
  logo?: string;
}

export interface Expense {
  nm: string;
  amt: number;
  fc: boolean;
}

export interface DayRecord {
  id: string; // YYYY-MM-DD
  open: number;
  cash: number;
  shb: number;
  ex: Expense[];
}

export interface ExpiryItem {
  id: string;
  name: string;
  qty: string;
  date: string; // YYYY-MM-DD
}

export interface RemitRecord {
  id: string;
  date: string; // YYYY-MM-DD
  who: string;
  acc: string;
  type: RemitMethod;
  pin: string;
  sar: number;
  mr: number;
  br: number;
  paid: boolean;
  paidAt?: string;
}

export interface AppData {
  cfg: ShopConfig[];
  days: DayRecord[];
  items: ExpiryItem[];
  remits: RemitRecord[];
}

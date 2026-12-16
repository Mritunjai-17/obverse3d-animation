export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY';
export type TagSide = 'left' | 'right';
export type OverlayKind =
  | 'qv'
  | 'bag'
  | 'search'
  | 'index'
  | 'account'
  | 'style'
  | null;
export type Department = 'MEN' | 'WOMEN' | 'KIDS';

export type ProductCategory =
  | 'JEANS'
  | 'TROUSERS'
  | 'SHIRTS'
  | 'TSHIRTS'
  | 'TOPS'
  | 'JACKETS'
  | 'HOODIES'
  | 'KURTIS'
  | 'VESTS'
  | 'KNITWEAR'
  | 'FOOTWEAR'
  | 'BAGS';

export interface CurrencyMeta {
  sym: string;
  rate: number;
  dec: number;
}

export interface PackshotCrop {
  sheet: string;
  sheetSize: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface VestaTryOnMeta {
  basePlate: string;
  wearPlate: string;
  packshot?: PackshotCrop;
}

export interface LookItem {
  id: string;
  code: string;
  name: string;
  price: number;
  x: number;
  y: number;
  side: TagSide;
  color: string;
  swatches: string[];
  z: number;
  desc: string;
  department?: Department;
  category?: ProductCategory;
  sizes?: readonly string[];
  img?: string;
  modelUrl?: string;
  tryOn?: VestaTryOnMeta;
}

export interface LookData {
  id: number;
  collab: string;
  short: string;
  season: string;
  img: string;
  box: [number, number, number, number];
  items: LookItem[];
}

export interface StudioArchiveEntry {
  look: LookData;
  item: LookItem;
  lookIndex: number | null;
  department: Department;
  category: ProductCategory;
}

export interface BagEntry {
  look: LookData;
  item: LookItem;
  color: string;
  size: string;
  qty: number;
}

export interface QuickViewState {
  look: LookData;
  item: LookItem;
  color: string;
  size: string | null;
  added: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  preferredSize: string;
  address: string;
  city: string;
  postal: string;
  signedIn?: boolean;
  clientId?: string;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  items: BagEntry[];
  subtotalUsd: number;
  discountUsd: number;
  shippingUsd: number;
  totalUsd: number;
  currency: CurrencyCode;
  method: 'standard' | 'express';
  paymentMethod?: 'card' | 'upi' | 'apple';
  status?: 'Confirmed' | 'Preparing' | 'Dispatched';
  recipient: string;
  city: string;
}

export interface FigureGeometry {
  imgLeft: number;
  imgTop: number;
  imgW: number;
  imgH: number;
  subjW: number;
  shadowLeft: number;
  shadowTop: number;
  shadowW: number;
  shadowH: number;
}

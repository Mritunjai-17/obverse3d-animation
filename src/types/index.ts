export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY';
export type TagSide = 'left' | 'right';
export type OverlayKind = 'qv' | 'bag' | 'search' | 'index' | null;
export type ProductCategory =
  | 'OUTERWEAR'
  | 'VESTS'
  | 'KNITWEAR'
  | 'SHELLS'
  | 'TROUSERS'
  | 'FOOTWEAR'
  | 'BAGS';

export interface CurrencyMeta {
  sym: string;
  rate: number;
  dec: number;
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
  category?: ProductCategory;
  img?: string;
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

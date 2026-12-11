import { create } from 'zustand';
import { LOOKS } from '@/constants/config';
import type {
  BagEntry,
  CurrencyCode,
  Department,
  LookData,
  LookItem,
  OverlayKind,
  ProductCategory,
  QuickViewState,
} from '@/types';

export type ActiveView = 'home' | 'department';

function getInitialDepartmentFromHash(): { view: ActiveView; dept: Department } {
  if (typeof window === 'undefined') return { view: 'home', dept: 'MEN' };
  const h = window.location.hash.replace('#', '').toUpperCase();
  if (h === 'MEN' || h === 'WOMEN' || h === 'KIDS') {
    return { view: 'department', dept: h };
  }
  return { view: 'home', dept: 'MEN' };
}

interface AppState {
  view: ActiveView;
  currentIndex: number;
  slideDir: number;
  prevCurrency: CurrencyCode;
  currency: CurrencyCode;
  currencyTick: number;
  bag: BagEntry[];
  bagBumpTick: number;
  activeOverlay: OverlayKind;
  qvState: QuickViewState | null;
  isFullscreen: boolean;
  introDone: boolean;
  toastMessage: string;
  toastVisible: boolean;
  cursorLabel: string;
  recMode: boolean;
  activeDepartment: Department;
  activeSubcategory: 'ALL' | ProductCategory;

  openDepartment: (department: Department, subcategory?: 'ALL' | ProductCategory) => void;
  goHome: (scrollToId?: string) => void;
  syncFromHash: () => void;
  setCurrentIndex: (index: number, dir?: number) => void;
  setSubcategory: (subcategory: 'ALL' | ProductCategory) => void;
  setCurrency: (next: CurrencyCode) => void;
  addToBag: (look: LookData, item: LookItem, color: string, size: string) => void;
  updateBagQty: (index: number, delta: number) => void;
  removeBagItem: (index: number) => void;
  openQuickView: (look: LookData, item: LookItem) => void;
  setQvColor: (color: string) => void;
  setQvSize: (size: string) => void;
  setQvAdded: (added: boolean) => void;
  openOverlay: (kind: OverlayKind) => void;
  closeOverlays: () => void;
  toggleFullscreen: () => void;
  setIntroDone: () => void;
  showToast: (msg: string) => void;
  setCursorLabel: (label: string) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;
const initialRoute = getInitialDepartmentFromHash();

export const useAppStore = create<AppState>((set, get) => ({
  view: initialRoute.view,
  currentIndex: 0,
  slideDir: 1,
  prevCurrency: 'USD',
  currency: 'USD',
  currencyTick: 0,
  bag: [],
  bagBumpTick: 0,
  activeOverlay: null,
  qvState: null,
  isFullscreen: false,
  introDone: false,
  toastMessage: '',
  toastVisible: false,
  cursorLabel: '',
  recMode:
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('rec'),
  activeDepartment: initialRoute.dept,
  activeSubcategory: 'ALL',

  openDepartment: (department, subcategory = 'ALL') => {
    if (get().isFullscreen) {
      document.body.classList.remove('fs');
    }
    if (typeof window !== 'undefined') {
      const targetHash = `#${department.toLowerCase()}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
    set({
      view: 'department',
      activeDepartment: department,
      activeSubcategory: subcategory,
      activeOverlay: null,
      isFullscreen: false,
    });
  },

  goHome: (scrollToId) => {
    if (typeof window !== 'undefined') {
      if (window.location.hash) {
        window.history.pushState(
          null,
          '',
          window.location.pathname + window.location.search
        );
      }
    }
    set({ view: 'home', activeOverlay: null });
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        if (scrollToId) {
          document.getElementById(scrollToId)?.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);
    }
  },

  syncFromHash: () => {
    const { view, dept } = getInitialDepartmentFromHash();
    set({
      view,
      activeDepartment: dept,
      activeSubcategory: 'ALL',
      activeOverlay: null,
    });
    if (view === 'department') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  },

  setCurrentIndex: (index, dir = 1) => {
    const n = ((index % LOOKS.length) + LOOKS.length) % LOOKS.length;
    set({ currentIndex: n, slideDir: dir });
  },

  setSubcategory: (activeSubcategory) => set({ activeSubcategory }),

  setCurrency: (next) => {
    const prev = get().currency;
    if (next === prev) return;
    set((s) => ({
      prevCurrency: prev,
      currency: next,
      currencyTick: s.currencyTick + 1,
    }));
  },

  addToBag: (look, item, color, size) => {
    set((state) => {
      const existingIdx = state.bag.findIndex(
        (b) => b.item.id === item.id && b.color === color && b.size === size
      );
      const nextBag = [...state.bag];
      if (existingIdx >= 0) {
        nextBag[existingIdx] = {
          ...nextBag[existingIdx],
          qty: nextBag[existingIdx].qty + 1,
        };
      } else {
        nextBag.push({ look, item, color, size, qty: 1 });
      }
      return { bag: nextBag };
    });
    get().showToast(`Added — ${item.name}, ${size}`);
  },

  updateBagQty: (index, delta) => {
    set((state) => {
      const nextBag = [...state.bag];
      const entry = nextBag[index];
      if (!entry) return state;
      const newQty = entry.qty + delta;
      if (newQty <= 0) {
        nextBag.splice(index, 1);
      } else {
        nextBag[index] = { ...entry, qty: newQty };
      }
      return { bag: nextBag, bagBumpTick: state.bagBumpTick + 1 };
    });
  },

  removeBagItem: (index) => {
    set((state) => {
      const nextBag = [...state.bag];
      nextBag.splice(index, 1);
      return { bag: nextBag, bagBumpTick: state.bagBumpTick + 1 };
    });
  },

  openQuickView: (look, item) =>
    set({
      activeOverlay: 'qv',
      qvState: {
        look,
        item,
        color: item.color,
        size: null,
        added: false,
      },
    }),

  setQvColor: (color) =>
    set((s) => (s.qvState ? { qvState: { ...s.qvState, color } } : s)),

  setQvSize: (size) =>
    set((s) => (s.qvState ? { qvState: { ...s.qvState, size } } : s)),

  setQvAdded: (added) =>
    set((s) => (s.qvState ? { qvState: { ...s.qvState, added } } : s)),

  openOverlay: (kind) => set({ activeOverlay: kind }),

  closeOverlays: () => set({ activeOverlay: null }),

  toggleFullscreen: () =>
    set((s) => {
      const next = !s.isFullscreen;
      document.body.classList.toggle('fs', next);
      return { isFullscreen: next };
    }),

  setIntroDone: () => set({ introDone: true }),

  showToast: (msg) => {
    clearTimeout(toastTimer);
    set({ toastMessage: msg, toastVisible: true });
    toastTimer = setTimeout(() => {
      set({ toastVisible: false });
    }, 2200);
  },

  setCursorLabel: (cursorLabel) => set({ cursorLabel }),
}));

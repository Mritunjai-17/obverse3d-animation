import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ALL_ARCHIVE_ENTRIES, LOOKS } from '@/constants/config';
import { buildInitialStock } from '@/data/inventory';
import {
  checkApiHealth,
  submitOrderRemote,
  syncRemoteStock,
  syncSessionRemote,
  type StockMap,
} from '@/services/apiClient';
import type {
  BagEntry,
  CurrencyCode,
  Department,
  LookData,
  LookItem,
  OrderRecord,
  OverlayKind,
  ProductCategory,
  QuickViewState,
  UserProfile,
} from '@/types';

export type ActiveView = 'home' | 'department';

function parseHashRoute(): {
  view: ActiveView;
  dept: Department;
  itemId: string | null;
} {
  if (typeof window === 'undefined') {
    return { view: 'home', dept: 'MEN', itemId: null };
  }
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [seg0, seg1] = raw.split('/');
  const upper = (seg0 || '').toUpperCase();
  if (upper === 'MEN' || upper === 'WOMEN' || upper === 'KIDS') {
    return { view: 'department', dept: upper, itemId: seg1 || null };
  }
  return { view: 'home', dept: 'MEN', itemId: null };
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
  wishlist: string[];
  orders: OrderRecord[];
  profile: UserProfile;
  promoCode: string;
  stock: StockMap;
  apiConnected: boolean;
  activeOverlay: OverlayKind;
  sizeGuideOpen: boolean;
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
  clearBag: () => void;
  toggleWishlist: (itemId: string, itemName?: string) => void;
  setPromoCode: (code: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  initBackend: () => Promise<void>;
  signInClient: (email: string, name?: string) => Promise<void>;
  signOutClient: () => void;
  reorderOrder: (order: OrderRecord) => void;
  getItemStock: (itemId: string, size: string) => number;
  placeOrder: (payload: {
    method: 'standard' | 'express';
    paymentMethod?: 'card' | 'upi' | 'apple';
    recipient: string;
    city: string;
    discountUsd: number;
    shippingUsd: number;
  }) => OrderRecord;
  openQuickView: (look: LookData, item: LookItem) => void;
  setQvColor: (color: string) => void;
  setQvSize: (size: string) => void;
  setQvAdded: (added: boolean) => void;
  openOverlay: (kind: OverlayKind) => void;
  setSizeGuideOpen: (open: boolean) => void;
  closeOverlays: () => void;
  toggleFullscreen: () => void;
  setIntroDone: () => void;
  showToast: (msg: string) => void;
  setCursorLabel: (label: string) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;
const initialRoute = parseHashRoute();
const defaultStock = buildInitialStock();

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      view: initialRoute.view,
      currentIndex: 0,
      slideDir: 1,
      prevCurrency: 'USD',
      currency: 'USD',
      currencyTick: 0,
      bag: [],
      bagBumpTick: 0,
      wishlist: [],
      orders: [],
      profile: {
        name: 'Guest Client',
        email: '',
        preferredSize: 'M',
        address: '',
        city: '',
        postal: '',
        signedIn: false,
      },
      promoCode: '',
      stock: defaultStock,
      apiConnected: false,
      activeOverlay: null,
      sizeGuideOpen: false,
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
          sizeGuideOpen: false,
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
        set({ view: 'home', activeOverlay: null, sizeGuideOpen: false });
        if (typeof window !== 'undefined') {
          setTimeout(() => {
            if (scrollToId) {
              document
                .getElementById(scrollToId)
                ?.scrollIntoView({ behavior: 'smooth' });
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }, 60);
        }
      },

      syncFromHash: () => {
        const { view, dept, itemId } = parseHashRoute();
        let nextOverlay: OverlayKind = null;
        let nextQv: QuickViewState | null = get().qvState;

        if (itemId) {
          const found = ALL_ARCHIVE_ENTRIES.find((e) => e.item.id === itemId);
          if (found) {
            nextOverlay = 'qv';
            nextQv = {
              look: found.look,
              item: found.item,
              color: found.item.color,
              size: null,
              added: false,
            };
          }
        }

        set({
          view,
          activeDepartment: dept,
          activeSubcategory: 'ALL',
          activeOverlay: nextOverlay,
          qvState: nextQv,
          sizeGuideOpen: false,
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

      getItemStock: (itemId, size) => {
        const s = get().stock[itemId]?.[size];
        return typeof s === 'number' ? s : 6;
      },

      initBackend: async () => {
        const health = await checkApiHealth();
        if (!health?.ok) {
          set({ apiConnected: false });
          return;
        }
        set({ apiConnected: true });
        const remoteStock = await syncRemoteStock(get().stock);
        if (remoteStock && Object.keys(remoteStock).length > 0) {
          set({ stock: remoteStock });
        }
      },

      signInClient: async (email, name) => {
        const cleanEmail = email.trim().toLowerCase();
        const fallbackName = name?.trim() || cleanEmail.split('@')[0] || 'Client';
        const nextProfile: UserProfile = {
          ...get().profile,
          email: cleanEmail,
          name: fallbackName,
          signedIn: true,
        };
        const res = await syncSessionRemote(nextProfile);
        if (res?.user) {
          set({
            apiConnected: true,
            profile: {
              ...nextProfile,
              clientId: res.user.id,
              name: res.user.name || fallbackName,
              preferredSize: res.user.preferredSize || nextProfile.preferredSize,
              address: res.user.address || nextProfile.address,
              city: res.user.city || nextProfile.city,
              postal: res.user.postal || nextProfile.postal,
            },
          });
        } else {
          set({
            profile: {
              ...nextProfile,
              clientId: nextProfile.clientId || `OBV-${Math.floor(100 + Math.random() * 900)}`,
            },
          });
        }
        get().showToast(`Signed in — ${cleanEmail}`);
      },

      signOutClient: () => {
        set((state) => ({
          profile: {
            ...state.profile,
            signedIn: false,
          },
        }));
        get().showToast('Signed out');
      },

      reorderOrder: (order) => {
        order.items.forEach((entry) => {
          get().addToBag(entry.look, entry.item, entry.color, entry.size);
        });
        set({ activeOverlay: 'bag' });
      },

      addToBag: (look, item, color, size) => {
        const state = get();
        const available = state.getItemStock(item.id, size);
        const currentQty = state.bag
          .filter((b) => b.item.id === item.id && b.size === size)
          .reduce((sum, b) => sum + b.qty, 0);

        if (available <= 0) {
          get().showToast(`Sold out — ${item.name} (${size})`);
          return;
        }
        if (currentQty >= available) {
          get().showToast(`Only ${available} left in size ${size}`);
          return;
        }

        set((prev) => {
          const existingIdx = prev.bag.findIndex(
            (b) => b.item.id === item.id && b.color === color && b.size === size
          );
          const nextBag = [...prev.bag];
          if (existingIdx >= 0) {
            nextBag[existingIdx] = {
              ...nextBag[existingIdx],
              qty: nextBag[existingIdx].qty + 1,
            };
          } else {
            nextBag.push({ look, item, color, size, qty: 1 });
          }
          return { bag: nextBag, bagBumpTick: prev.bagBumpTick + 1 };
        });
        get().showToast(`Added — ${item.name}, ${size}`);
      },

      updateBagQty: (index, delta) => {
        const state = get();
        const entry = state.bag[index];
        if (!entry) return;
        if (delta > 0) {
          const available = state.getItemStock(entry.item.id, entry.size);
          if (entry.qty + delta > available) {
            state.showToast(`Only ${available} left in size ${entry.size}`);
            return;
          }
        }
        set((prev) => {
          const nextBag = [...prev.bag];
          const cur = nextBag[index];
          if (!cur) return prev;
          const newQty = cur.qty + delta;
          if (newQty <= 0) {
            nextBag.splice(index, 1);
          } else {
            nextBag[index] = { ...cur, qty: newQty };
          }
          return { bag: nextBag, bagBumpTick: prev.bagBumpTick + 1 };
        });
      },

      removeBagItem: (index) => {
        set((state) => {
          const nextBag = [...state.bag];
          nextBag.splice(index, 1);
          return { bag: nextBag, bagBumpTick: state.bagBumpTick + 1 };
        });
      },

      clearBag: () => set((s) => ({ bag: [], bagBumpTick: s.bagBumpTick + 1 })),

      toggleWishlist: (itemId, itemName) => {
        const exists = get().wishlist.includes(itemId);
        set((state) => ({
          wishlist: exists
            ? state.wishlist.filter((id) => id !== itemId)
            : [...state.wishlist, itemId],
        }));
        get().showToast(
          exists
            ? `Removed from saved${itemName ? ` — ${itemName}` : ''}`
            : `Saved${itemName ? ` — ${itemName}` : ''}`
        );
      },

      setPromoCode: (promoCode) => set({ promoCode }),

      updateProfile: (patch) => {
        set((state) => ({ profile: { ...state.profile, ...patch } }));
        const next = { ...get().profile, ...patch };
        if (next.email && next.signedIn) {
          void syncSessionRemote(next);
        }
      },

      placeOrder: ({ method, paymentMethod = 'card', recipient, city, discountUsd, shippingUsd }) => {
        const state = get();
        const subtotalUsd = state.bag.reduce(
          (sum, e) => sum + e.item.price * e.qty,
          0
        );
        const totalUsd = Math.max(0, subtotalUsd - discountUsd + shippingUsd);
        const order: OrderRecord = {
          id: `OBV-${Math.floor(1000 + Math.random() * 9000)}`,
          createdAt: new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          items: [...state.bag],
          subtotalUsd,
          discountUsd,
          shippingUsd,
          totalUsd,
          currency: state.currency,
          method,
          paymentMethod,
          status: 'Confirmed',
          recipient,
          city,
        };

        const nextStock: StockMap = { ...state.stock };
        for (const entry of state.bag) {
          const curMap = { ...(nextStock[entry.item.id] || {}) };
          const curQty = typeof curMap[entry.size] === 'number' ? curMap[entry.size] : 6;
          curMap[entry.size] = Math.max(0, curQty - entry.qty);
          nextStock[entry.item.id] = curMap;
        }

        set((s) => ({
          orders: [order, ...s.orders],
          bag: [],
          promoCode: '',
          stock: nextStock,
          bagBumpTick: s.bagBumpTick + 1,
        }));

        void submitOrderRemote(order).then((res) => {
          if (res?.stock) {
            set({ stock: res.stock, apiConnected: true });
          }
        });

        return order;
      },

      openQuickView: (look, item) => {
        if (typeof window !== 'undefined' && get().view === 'department') {
          const dept = (item.department ?? get().activeDepartment).toLowerCase();
          const target = `#${dept}/${item.id}`;
          if (window.location.hash !== target) {
            window.history.replaceState(null, '', target);
          }
        }
        set({
          activeOverlay: 'qv',
          sizeGuideOpen: false,
          qvState: {
            look,
            item,
            color: item.color,
            size: null,
            added: false,
          },
        });
      },

      setQvColor: (color) =>
        set((s) => (s.qvState ? { qvState: { ...s.qvState, color } } : s)),

      setQvSize: (size) =>
        set((s) => (s.qvState ? { qvState: { ...s.qvState, size } } : s)),

      setQvAdded: (added) =>
        set((s) => (s.qvState ? { qvState: { ...s.qvState, added } } : s)),

      openOverlay: (kind) => set({ activeOverlay: kind, sizeGuideOpen: false }),

      setSizeGuideOpen: (sizeGuideOpen) => set({ sizeGuideOpen }),

      closeOverlays: () => {
        if (typeof window !== 'undefined' && get().view === 'department') {
          const target = `#${get().activeDepartment.toLowerCase()}`;
          if (window.location.hash !== target) {
            window.history.replaceState(null, '', target);
          }
        }
        set({ activeOverlay: null, sizeGuideOpen: false });
      },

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
    }),
    {
      name: 'obverse-store-v1',
      partialize: (state) => ({
        bag: state.bag,
        currency: state.currency,
        wishlist: state.wishlist,
        orders: state.orders,
        profile: state.profile,
        stock: state.stock,
      }),
    }
  )
);

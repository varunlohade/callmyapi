import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Collection,
  CollectionItem,
  RequestData,
  RequestItem,
  RequestTab,
  ResponseData,
  emptyRequest,
} from './types';

interface State {
  collections: Collection[];
  tabs: RequestTab[];
  activeTabId: string | null;

  // collections
  addCollection: (name: string) => string;
  importCollection: (c: Collection) => void;
  renameItem: (collectionId: string, itemId: string, name: string) => void;
  deleteCollection: (id: string) => void;
  deleteItem: (collectionId: string, itemId: string) => void;
  addRequestToCollection: (collectionId: string, name: string) => void;
  saveTabToCollection: (tabId: string, collectionId: string) => void;

  // tabs
  openRequest: (collectionId: string, item: RequestItem) => void;
  newTab: () => void;
  openRequestData: (request: RequestData, name: string) => void;
  closeTab: (tabId: string) => void;
  setActiveTab: (tabId: string) => void;
  updateRequest: (tabId: string, patch: Partial<RequestData>) => void;
  setLoading: (tabId: string, loading: boolean) => void;
  setResponse: (tabId: string, response: ResponseData | null) => void;
}

const findAndUpdate = (
  items: CollectionItem[],
  itemId: string,
  fn: (item: CollectionItem) => CollectionItem | null,
): CollectionItem[] => {
  const out: CollectionItem[] = [];
  for (const item of items) {
    if (item.id === itemId) {
      const next = fn(item);
      if (next) out.push(next);
      continue;
    }
    if (item.type === 'folder') {
      out.push({ ...item, items: findAndUpdate(item.items, itemId, fn) });
    } else {
      out.push(item);
    }
  }
  return out;
};

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      collections: [],
      tabs: [],
      activeTabId: null,

      addCollection: (name) => {
        const id = crypto.randomUUID();
        set((s) => ({
          collections: [...s.collections, { id, name, items: [] }],
        }));
        return id;
      },

      importCollection: (c) => {
        set((s) => ({ collections: [...s.collections, c] }));
      },

      renameItem: (collectionId, itemId, name) => {
        set((s) => ({
          collections: s.collections.map((col) => {
            if (col.id !== collectionId) return col;
            if (col.id === itemId) return { ...col, name };
            return {
              ...col,
              items: findAndUpdate(col.items, itemId, (item) => ({
                ...item,
                name,
              })),
            };
          }),
        }));
      },

      deleteCollection: (id) => {
        set((s) => ({ collections: s.collections.filter((c) => c.id !== id) }));
      },

      deleteItem: (collectionId, itemId) => {
        set((s) => ({
          collections: s.collections.map((col) =>
            col.id !== collectionId
              ? col
              : { ...col, items: findAndUpdate(col.items, itemId, () => null) },
          ),
        }));
      },

      addRequestToCollection: (collectionId, name) => {
        const newItem: RequestItem = {
          type: 'request',
          id: crypto.randomUUID(),
          name,
          request: emptyRequest(),
        };
        set((s) => ({
          collections: s.collections.map((c) =>
            c.id === collectionId ? { ...c, items: [...c.items, newItem] } : c,
          ),
        }));
        // open the new request immediately
        get().openRequest(collectionId, newItem);
      },

      saveTabToCollection: (tabId, collectionId) => {
        const tab = get().tabs.find((t) => t.id === tabId);
        if (!tab) return;
        const itemId = tab.sourceId ?? crypto.randomUUID();
        const item: RequestItem = {
          type: 'request',
          id: itemId,
          name: tab.name,
          request: tab.request,
        };

        set((s) => ({
          collections: s.collections.map((c) => {
            if (c.id !== collectionId) return c;
            const exists = (items: CollectionItem[]): boolean =>
              items.some(
                (i) =>
                  i.id === itemId ||
                  (i.type === 'folder' && exists(i.items)),
              );
            if (exists(c.items)) {
              return {
                ...c,
                items: findAndUpdate(c.items, itemId, () => item),
              };
            }
            return { ...c, items: [...c.items, item] };
          }),
          tabs: s.tabs.map((t) =>
            t.id === tabId ? { ...t, sourceId: itemId, dirty: false } : t,
          ),
        }));
      },

      openRequest: (_collectionId, item) => {
        // If already open, just focus it
        const existing = get().tabs.find((t) => t.sourceId === item.id);
        if (existing) {
          set({ activeTabId: existing.id });
          return;
        }
        const tab: RequestTab = {
          id: crypto.randomUUID(),
          name: item.name,
          request: structuredClone(item.request),
          response: null,
          loading: false,
          dirty: false,
          sourceId: item.id,
        };
        set((s) => ({ tabs: [...s.tabs, tab], activeTabId: tab.id }));
      },

      newTab: () => {
        const tab: RequestTab = {
          id: crypto.randomUUID(),
          name: 'Untitled request',
          request: emptyRequest(),
          response: null,
          loading: false,
          dirty: false,
        };
        set((s) => ({ tabs: [...s.tabs, tab], activeTabId: tab.id }));
      },

      openRequestData: (request, name) => {
        const tab: RequestTab = {
          id: crypto.randomUUID(),
          name,
          request,
          response: null,
          loading: false,
          dirty: true,
        };
        set((s) => ({ tabs: [...s.tabs, tab], activeTabId: tab.id }));
      },

      closeTab: (tabId) => {
        set((s) => {
          const tabs = s.tabs.filter((t) => t.id !== tabId);
          let active = s.activeTabId;
          if (active === tabId) {
            const idx = s.tabs.findIndex((t) => t.id === tabId);
            active = tabs[idx]?.id ?? tabs[idx - 1]?.id ?? tabs[0]?.id ?? null;
          }
          return { tabs, activeTabId: active };
        });
      },

      setActiveTab: (tabId) => set({ activeTabId: tabId }),

      updateRequest: (tabId, patch) => {
        set((s) => ({
          tabs: s.tabs.map((t) =>
            t.id === tabId
              ? { ...t, request: { ...t.request, ...patch }, dirty: true }
              : t,
          ),
        }));
      },

      setLoading: (tabId, loading) => {
        set((s) => ({
          tabs: s.tabs.map((t) => (t.id === tabId ? { ...t, loading } : t)),
        }));
      },

      setResponse: (tabId, response) => {
        set((s) => ({
          tabs: s.tabs.map((t) =>
            t.id === tabId ? { ...t, response, loading: false } : t,
          ),
        }));
      },
    }),
    {
      name: 'callmyapi-store-v1',
      partialize: (s) => ({
        collections: s.collections,
        tabs: s.tabs.map((t) => ({ ...t, response: null, loading: false })),
        activeTabId: s.activeTabId,
      }),
    },
  ),
);

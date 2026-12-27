import { createMemo, createSignal, createUniqueId } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createStore } from "solid-js";
import type {
  ExternalToast,
  PromiseT,
  ToastT,
  ToastTypes,
} from "../Toast/Toast.types";

export type CreateToastInput = ExternalToast & {
  message?: JSX.Element;
  type?: ToastTypes;
  jsx?: JSX.Element;
  promise?: PromiseT;
};

export interface ToastStore {
  useSonner: () => { readonly toasts: ToastT[] };
  getToasts: () => ToastT[];
  getHistory: () => ToastT[];
  createToast: (data: CreateToastInput) => string;
  dismissToast: (id?: string) => string | undefined;
  removeToast: (id: string) => void;
  clearHistory: () => void;
}

const HISTORY_LIMIT = 20;

/**
 * 创建一份独立的 toast 状态。
 *
 * 默认导出仍是模块级单例（浏览器全局 toast 的语义）；SSR/多请求场景应
 * 每个请求创建一份，并把同一实例同时用于 toast API 与 <Toaster store>。
 */
export function createToastStore(): ToastStore {
  // 内部按"旧 → 新"追加存储：数组 store 的插入会让 index 0 换成新对象，
  // 新 toast 与旧队首字段大多相同，Solid 会误判成 spread-copy 替换容器。
  const [storedToasts, setToasts] = createStore<ToastT[]>([]);
  const publicToasts = createMemo(() => [...storedToasts].reverse());
  const [history, setHistory] = createSignal<ToastT[]>([]);

  const pushHistory = (toast: ToastT): void => {
    setHistory((prev) => [toast, ...prev].slice(0, HISTORY_LIMIT));
  };

  const createToast = (data: CreateToastInput): string => {
    const id = data.id ?? createUniqueId();

    setToasts((list) => {
      const existing = list.find((toast) => toast.id === id);
      const next: ToastT = {
        ...data,
        id,
        // 更新已有 toast 时，未传入的 title/dismissible 必须保留旧值，
        // 不能在 settle/同 id 更新时把 dismissible:false 重置成 true。
        title: data.message ?? existing?.title,
        dismissible: data.dismissible ?? existing?.dismissible ?? true,
      } as ToastT;

      if (existing) {
        Object.assign(existing, next, { delete: false });
      } else {
        list.push(next);
      }
    });

    return id;
  };

  const dismissToast = (id?: string) => {
    setToasts((list) => {
      if (id !== undefined) {
        const toast = list.find((item) => item.id === id);
        if (toast) toast.delete = true;
        return;
      }
      for (const toast of list) toast.delete = true;
    });

    return id;
  };

  const removeToast = (id: string) => {
    let removed: ToastT | undefined;
    setToasts((list) => {
      const index = list.findIndex((toast) => toast.id === id);
      if (index === -1) return;
      [removed] = list.splice(index, 1);
    });
    if (removed) pushHistory(removed);
  };

  return {
    useSonner: () => ({
      get toasts() {
        return publicToasts();
      },
    }),
    getToasts: () => publicToasts(),
    getHistory: () => history(),
    createToast,
    dismissToast,
    removeToast,
    clearHistory: () => setHistory([]),
  };
}

const defaultStore = createToastStore();

export const useSonner = defaultStore.useSonner;
export const getToasts = defaultStore.getToasts;
export const getHistory = defaultStore.getHistory;
export const createToast = defaultStore.createToast;
export const dismissToast = defaultStore.dismissToast;
export const removeToast = defaultStore.removeToast;
export const clearToastHistory = defaultStore.clearHistory;

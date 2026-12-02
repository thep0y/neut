import { createMemo, createSignal, createUniqueId } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createStore } from "solid-js";
import type {
  ExternalToast,
  PromiseT,
  ToastT,
  ToastTypes,
} from "../Toast/Toast.types";

/**
 * 全部 toast 的单一数据源。
 *
 * 只在本模块内写入：外部通过 `useSonner()` 读取、通过下面三个原语修改，
 * 保证"列表怎么变"只有一处实现（更新同 id、标记删除、真正移除）。
 */
/**
 * 内部按"旧 → 新"追加存储。
 *
 * 不能在前端直接 `unshift`：数组 store 的插入会让 index 0 换成新对象，
 * 新 toast 与旧队首字段大多相同（默认 type/dismissible 等），Solid 会误判成
 * "spread-copy 替换容器"（IMMUTABLE_UPDATE_IN_STORE）。追加只新增 index，
 * 已有对象身份不变。
 */
const [storedToasts, setToasts] = createStore<ToastT[]>([]);

/** 对外仍是"新 → 旧"：由 memo 反转，已有 toast 的对象身份保持不变 */
const publicToasts = createMemo(() => [...storedToasts].reverse());

export function useSonner() {
  return {
    get toasts() {
      return publicToasts();
    },
  };
}

export function getToasts() {
  return publicToasts();
}

/**
 * 已移除 toast 的历史（新 → 旧），供调试/回放使用。
 * 与 Sonner 的 `getHistory()` 语义对齐：返回的是**曾经出现过、已经移除**的记录，
 * 而不是当前列表；当前列表请用 `getToasts()`。
 */
const HISTORY_LIMIT = 20;
const [history, setHistory] = createSignal<ToastT[]>([]);

export function getHistory(): ToastT[] {
  return history();
}

function pushHistory(toast: ToastT): void {
  setHistory((prev) => [toast, ...prev].slice(0, HISTORY_LIMIT));
}

/** 清空历史；主要用于测试与"登出/切换会话"这类需要丢弃回放的场景。 */
export function clearToastHistory(): void {
  setHistory([]);
}

export type CreateToastInput = ExternalToast & {
  message?: JSX.Element;
  type?: ToastTypes;
  jsx?: JSX.Element;
  promise?: PromiseT;
};

/**
 * 新建一条 toast；同 id 已存在时原地更新（`message` 缺省则保留原标题）。
 * 新 toast 插到队首，因此列表顺序天然是"新 → 旧"。
 */
export function createToast(data: CreateToastInput): string {
  const id = data.id ?? createUniqueId();

  setToasts((list) => {
    const existing = list.find((toast) => toast.id === id);
    const next: ToastT = {
      ...data,
      id,
      title: data.message,
      dismissible: data.dismissible ?? true,
    } as ToastT;

    if (existing) {
      Object.assign(existing, next, {
        title: data.message ?? existing.title,
        // 同 id 重新发送必须清掉退场标记；否则新内容仍会被当成“正在关闭”，
        // 200ms 后从列表移除（Sonner 的同 id 复活语义）。
        delete: false,
      });
    } else {
      list.push(next);
    }
  });

  return id;
}

/** 标记退场：真正的移除发生在退场动画结束后（由 Toast 调 `removeToast`）。 */
export function dismissToast(id?: string) {
  setToasts((list) => {
    if (id !== undefined) {
      const toast = list.find((item) => item.id === id);
      if (toast) toast.delete = true;
      return;
    }
    for (const toast of list) toast.delete = true;
  });

  return id;
}

export function removeToast(id: string) {
  // 先移除再记录：store 的 producer 里不写其它响应式源。
  let removed: ToastT | undefined;
  setToasts((list) => {
    const index = list.findIndex((toast) => toast.id === id);
    if (index === -1) return;
    [removed] = list.splice(index, 1);
  });
  if (removed) pushHistory(removed);
}

import { createMemo, createUniqueId } from "solid-js";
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

export function getHistory() {
  return publicToasts();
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
  setToasts((list) => {
    const index = list.findIndex((toast) => toast.id === id);
    if (index !== -1) list.splice(index, 1);
  });
}

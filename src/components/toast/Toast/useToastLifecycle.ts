import { type Accessor, createEffect, createSignal, onSettled } from "solid-js";
import type { ToastT } from "./Toast.types";

/** 未指定 duration 时的存活时间 */
export const TOAST_LIFETIME = 4000;
/** 退场动画时长：状态先变 closed，动画结束后才通知父级移除 */
export const EXIT_ANIMATION_MS = 200;

export interface UseToastLifecycleOptions {
  /** 当前 toast 数据（响应式读取，外部可随时改写 delete/duration） */
  toast: Accessor<ToastT>;
  /** Toaster 级别的兜底 duration */
  duration: Accessor<number | undefined>;
  /** 退场动画结束后的真正移除 */
  onRemove: (id: string) => void;
}

export interface ToastLifecycle {
  /** open 表示已进入；closed 表示正在退场（或尚未进入） */
  animationState: Accessor<"open" | "closed">;
  close: () => void;
}

/** 退场所需的一份已提交快照；effect 回调只消费它，避免在 untracked 阶段读 store */
interface ToastSnapshot {
  toast: ToastT;
  id: string;
  deleted: boolean;
  loading: boolean;
  duration: number | undefined;
  fallbackDuration: number | undefined;
  onDismiss: ToastT["onDismiss"];
  onAutoClose: ToastT["onAutoClose"];
}

/**
 * Toast 的进出场生命周期：只关心"什么时候 open、什么时候 closed、什么时候移除"，
 * 不关心长什么样。渲染层订阅 `animationState` 决定 data-state 与动画。
 *
 * - 挂载后延后一帧再置 open：让浏览器先以 closed 状态完成首次绘制，动画才有起点；
 * - `close()` 幂等：退场中的重复调用不会重复回调与重复排队移除；
 * - 外部 dismiss（`toast.delete`）复用了同一条退场路径，避免两套退出逻辑；
 * - loading 类型、`duration` 为 `0`/`Infinity` 时视为常驻，不安排自动关闭。
 */
export function useToastLifecycle(
  options: UseToastLifecycleOptions,
): ToastLifecycle {
  const [animationState, setAnimationState] = createSignal<"open" | "closed">(
    "closed",
  );
  // signal 写入是 staged 的；close 幂等必须用同步标记判断，否则同一 tick
  // 连续 close 会重复回调、重复排队移除。
  let open = false;

  onSettled(() => {
    const raf = requestAnimationFrame(() => {
      open = true;
      setAnimationState("open");
    });
    return () => cancelAnimationFrame(raf);
  });

  // 退场需要的所有数据在 compute 阶段一次性取出：Solid 2 的 effect 回调是
  // untracked 的，直接读 store 会触发 STRICT_READ_UNTRACKED 警告，也拿不到更新。
  const snapshotToast = (): ToastSnapshot => {
    const toast = options.toast();
    return {
      toast,
      id: toast.id,
      deleted: toast.delete === true,
      loading: toast.type === "loading",
      duration: toast.duration,
      fallbackDuration: options.duration(),
      onDismiss: toast.onDismiss,
      onAutoClose: toast.onAutoClose,
    };
  };

  const finishClose = (snapshot: ToastSnapshot) => {
    if (!open) return;
    open = false;

    setAnimationState("closed");
    snapshot.onDismiss?.(snapshot.toast);
    setTimeout(() => options.onRemove(snapshot.id), EXIT_ANIMATION_MS);
  };

  const close = () => finishClose(snapshotToast());

  // 外部 dismiss：把 delete 标记转换成退场动画（effect 只消费快照，不读 store）。
  createEffect(
    () => ({ snapshot: snapshotToast(), state: animationState() }),
    ({ snapshot, state }) => {
      if (snapshot.deleted && state === "open") finishClose(snapshot);
    },
  );

  // 自动关闭计时器：compute 订阅 delete/type/duration 与 Toaster 级兜底 duration，
  // effect 只负责排定时器并返回清理函数。
  createEffect(snapshotToast, (snapshot) => {
    if (
      snapshot.deleted ||
      snapshot.loading ||
      snapshot.duration === Infinity ||
      snapshot.duration === 0
    ) {
      return;
    }

    const delay =
      snapshot.duration ?? snapshot.fallbackDuration ?? TOAST_LIFETIME;
    const timer = setTimeout(() => {
      snapshot.onAutoClose?.(snapshot.toast);
      finishClose(snapshot);
    }, delay);

    return () => clearTimeout(timer);
  });

  return { animationState, close };
}

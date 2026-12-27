import { type Accessor, createEffect, createSignal, onSettled } from "solid-js";
import type { ToastT } from "./Toast.types";
import { TOAST_EXIT_ANIMATION_MS } from "./Toast.constants";

/** 未指定 duration 时的存活时间 */
const TOAST_LIFETIME = 4000;

interface UseToastLifecycleOptions {
  /** 当前 toast 数据（响应式读取，外部可随时改写 delete/duration） */
  toast: Accessor<ToastT>;
  /** Toaster 级别的兜底 duration */
  duration: Accessor<number | undefined>;
  /** 退场动画结束后的真正移除 */
  onRemove: (id: string) => void;
  /** 当前 toast 的退场动画时长；调用方覆盖 animation-duration 时同步兜底定时器 */
  exitDuration?: Accessor<number>;
}

type ToastPauseSource = "hover" | "focus" | "hidden";

interface ToastLifecycle {
  /** open 表示已进入；closed 表示正在退场（或尚未进入） */
  animationState: Accessor<"open" | "closed">;
  close: () => void;
  /** 退场动画真正结束：立即移除，不再等 200ms 兜底（animationend 调用） */
  completeExit: () => void;
  /** 悬停/聚焦/页面隐藏时暂停自动关闭计时，离开后恢复剩余时间 */
  pause: (source?: ToastPauseSource) => void;
  resume: (source?: ToastPauseSource) => void;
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
  // 自动关闭可能早于入场 rAF（隐藏标签页里 rAF 被挂起）；先记下，等 open 后收尾。
  let closeRequested = false;

  // 自动关闭计时器与暂停状态。剩余时间用 Date.now 差值累计，恢复时从
  // 剩余值重新计时，而不是重置成完整 duration。
  let timer: ReturnType<typeof setTimeout> | undefined;
  let remaining = 0;
  let startedAt = 0;
  // 只有存在有限正数 duration 时才允许 pause/resume 重排定时器；
  // loading、0、Infinity 都没有可恢复的自动关闭行为。
  let autoCloseArmed = false;
  // 暂停源集合：hover / focus / 页面隐藏互相独立，任一源释放都不能提前恢复。
  const pauses = new Set<ToastPauseSource>();
  let exitTimer: ReturnType<typeof setTimeout> | undefined;
  /** 正在退场的 toast id；animationend 与兜底定时器只允许其中一个完成移除 */
  let exitingId: string | undefined;
  // 只有“外部 dismiss 触发”的关闭才允许同 id 复活；自然超时关闭不复活。
  let revivable = false;

  const clearTimer = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  const startTimer = () => {
    startedAt = Date.now();
    timer = setTimeout(() => {
      timer = undefined;
      onAutoClose();
    }, remaining);
  };

  const pause = (source: ToastPauseSource = "hover") => {
    if (pauses.has(source)) return;
    pauses.add(source);
    // 第一个暂停源生效时才扣减剩余时间；后续源只登记，不重复扣减。
    if (pauses.size > 1 || timer === undefined) return;
    clearTimer();
    remaining = Math.max(0, remaining - (Date.now() - startedAt));
  };

  const resume = (source: ToastPauseSource = "hover") => {
    if (
      !pauses.delete(source) ||
      pauses.size > 0 ||
      timer !== undefined ||
      !autoCloseArmed
    )
      return;
    startTimer();
  };

  // 定时器只会在自动关闭 effect 写入该回调并置 autoCloseArmed 之后启动。
  let onAutoClose!: () => void;

  onSettled(() => {
    const raf = requestAnimationFrame(() => {
      open = true;
      setAnimationState("open");
      if (closeRequested) {
        closeRequested = false;
        finishClose(snapshotToast());
      }
    });
    return () => cancelAnimationFrame(raf);
  });

  // 页面隐藏时暂停，回来再恢复；卸载统一清理两个计时器。
  onSettled(() => {
    const onVisibilityChange = () => {
      if (document.hidden) pause("hidden");
      else resume("hidden");
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    if (document.hidden) pause("hidden");
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      clearTimer();
      if (exitTimer !== undefined) clearTimeout(exitTimer);
    };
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

  const finishClose = (snapshot: ToastSnapshot, allowRevive = false) => {
    if (!open) {
      closeRequested = true;
      return;
    }
    open = false;
    revivable = allowRevive;
    autoCloseArmed = false;
    clearTimer();
    pauses.clear();

    setAnimationState("closed");
    snapshot.onDismiss?.(snapshot.toast);
    exitingId = snapshot.id;
    exitTimer = setTimeout(
      completeExit,
      options.exitDuration?.() ?? TOAST_EXIT_ANIMATION_MS,
    );
  };

  function completeExit() {
    if (exitTimer === undefined) return;
    clearTimeout(exitTimer);
    exitTimer = undefined;
    // exitTimer 只会在 finishClose 设置 exitingId 之后存在。
    const id = exitingId as string;
    exitingId = undefined;
    options.onRemove(id);
  }

  const close = () => finishClose(snapshotToast());

  /** 同 id 在退场完成前重新创建：撤销关闭，回到 open（计时器由 auto effect 重排）。 */
  const revive = () => {
    revivable = false;
    exitingId = undefined;
    clearTimeout(exitTimer);
    exitTimer = undefined;
    open = true;
    setAnimationState("open");
  };

  // 外部 dismiss：把 delete 标记转换成退场动画（effect 只消费快照，不读 store）。
  createEffect(
    () => ({ snapshot: snapshotToast(), state: animationState() }),
    ({ snapshot, state }) => {
      if (snapshot.deleted && state === "open") {
        finishClose(snapshot, true);
      } else if (!snapshot.deleted && state === "closed" && revivable) {
        revive();
      }
    },
  );

  // 自动关闭计时器：compute 订阅 delete/type/duration 与 Toaster 级兜底 duration，
  // effect 只负责排定时器并返回清理函数。
  createEffect(snapshotToast, (snapshot) => {
    autoCloseArmed = false;
    clearTimer();
    if (snapshot.deleted || snapshot.loading) return;

    // 先解析最终 delay 再判断常驻：Toaster 级 duration=Infinity/0 同样生效。
    const delay =
      snapshot.duration ?? snapshot.fallbackDuration ?? TOAST_LIFETIME;
    if (!Number.isFinite(delay) || delay <= 0) return;

    remaining = delay;
    onAutoClose = () => {
      snapshot.onAutoClose?.(snapshot.toast);
      finishClose(snapshot);
    };
    autoCloseArmed = true;
    // 有暂停源时先不排计时器；最后一个源 resume 时再从完整剩余时间开始。
    if (pauses.size === 0) startTimer();

    return clearTimer;
  });

  return { animationState, close, completeExit, pause, resume };
}

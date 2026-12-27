import { cn } from "~/utils";
import { X } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import type { ToastT } from "./Toast.types";

/**
 * 关闭按钮。只负责"长什么样 + 报告点击"，是否显示、点了之后做什么
 * 都由调用方决定（关闭本身属于生命周期，不在渲染层）。
 */
export function ToastCloseButton(props: {
  ariaLabel?: string;
  class?: string;
  icon?: JSX.Element;
  onClose: () => void;
}) {
  return (
    <button
      type="button"
      data-slot="toast-close"
      aria-label={props.ariaLabel ?? "Close toast"}
      class={cn(
        "absolute top-1.5 right-1.5 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50",
        props.class,
      )}
      onClick={(): void => props.onClose()}
    >
      {props.icon ?? <X class="size-3.5" />}
    </button>
  );
}

/** 关闭按钮的可见性：显式开启、可关闭、且不是常驻的 loading */
export function isCloseButtonVisible(
  toast: ToastT,
  closeButton: boolean,
): boolean {
  const type = toast.type ?? "default";
  return closeButton && toast.dismissible !== false && type !== "loading";
}

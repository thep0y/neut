import { Show, createMemo } from "solid-js";
import { cn } from "~/utils";
import { toastVariants } from "./Toast.styles";
import type {
  ToastClassnames,
  ToastIcons,
  ToastProps,
  ToastT,
  ToastVariant,
} from "./Toast.types";
import type { JSX } from "@solidjs/web";
import {
  getAnimationClasses,
  getToastStyle,
  resolveExitAnimationMs,
} from "./Toast.utils";
import { ToastActions } from "./ToastActions";
import { ToastCloseButton, isCloseButtonVisible } from "./ToastCloseButton";
import { ToastContent } from "./ToastContent";
import { ToastIcon } from "./ToastIcon";
import { useToastLifecycle } from "./useToastLifecycle";
import { TOAST_EXIT_ANIMATION_MS } from "./Toast.constants";
import { useToastSwipe } from "./useToastSwipe";

/**
 * 单条 toast 的骨架：状态属性（data-*）+ 尺寸/层叠样式 + 四个插槽。
 *
 * 渲染层只做组合，具体内容分别由
 * `ToastIcon` / `ToastContent` / `ToastActions` / `ToastCloseButton` 承担，
 * 进出场与自动关闭由 `useToastLifecycle` 承担。
 */
export function Toast(props: ToastProps) {
  const local = props;

  const toast = () => local.toast;
  const toastType = createMemo(() => toast().type ?? "default");
  const richColors = createMemo(
    () => toast().richColors ?? local.defaultRichColors ?? false,
  );

  /**
   * 表面样式优先级：单条 toast > Toaster 级（toastOptions / Toaster）> 旧的
   * `richColors` 布尔值（`true` 等价于 `semantic`）> 默认 `popover`。
   */
  const variant = createMemo<ToastVariant>(
    () =>
      toast().variant ??
      local.variant ??
      (richColors() ? "semantic" : "popover"),
  );

  const { animationState, close, completeExit, pause, resume } =
    useToastLifecycle({
      toast,
      duration: () => local.duration,
      onRemove: (id) => local.onRemove(id),
      // 调用方通过 style 覆盖 animation-duration 时，移除兜底也要跟着变
      exitDuration: () =>
        resolveExitAnimationMs({ ...local.style, ...toast().style }),
    });

  const invert = () => toast().invert ?? local.invert ?? false;

  const classes = () => ({ ...local.classes, ...toast().classes });

  // 滑动关闭：多选/loading/dismissible=false 不参与。方向缺省按位置推导由
  // ToastViewport 传入；单条 toast 也可用 position 影响默认方向。
  const swipe = useToastSwipe({
    enabled: () =>
      (toast().dismissible ?? true) !== false && toastType() !== "loading",
    directions: () => local.swipeDirections ?? [],
    onDismiss: close,
  });

  // 优先级：单条 toast.style > Toaster 级（toastOptions.style）> 堆叠布局。
  // getToastStyle 已把 toast.style 合进来，所以 Toaster 级必须垫在它下面。
  const toastStyle = () => ({
    // CSS 动画时长与 useToastLifecycle 的移除兜底共用同一常量；
    // 放在用户 style 之前，允许调用方覆盖。
    "animation-duration": `${TOAST_EXIT_ANIMATION_MS}ms`,
    "--toast-exit-duration": `${TOAST_EXIT_ANIMATION_MS}ms`,
    ...local.style,
    ...getToastStyle({
      toast: toast(),
      index: local.index,
      total: local.total,
      expanded: local.expanded,
      position: local.position,
      gap: local.gap,
    }),
    ...swipe.style(),
  });

  const animationClasses = () =>
    getAnimationClasses({
      index: local.index,
      expanded: local.expanded,
      position: local.position,
    });

  return (
    <li
      data-slot="toast"
      data-type={toastType()}
      data-state={animationState()}
      data-variant={variant()}
      data-rich-colors={richColors() ? "" : undefined}
      data-invert={invert() ? "" : undefined}
      data-swiping={swipe.offset() ? "" : undefined}
      onPointerDown={swipe.onPointerDown}
      onPointerMove={swipe.onPointerMove}
      onPointerUp={swipe.onPointerUp}
      onPointerCancel={swipe.onPointerCancel}
      data-testid={toast().testId}
      onPointerEnter={() => pause("hover")}
      onPointerLeave={() => resume("hover")}
      onFocusIn={() => pause("focus")}
      onFocusOut={() => resume("focus")}
      onAnimationEnd={(event) => {
        // 只接受自身退场动画；子元素动画冒泡不能提前移除整条 toast。
        if (event.target !== event.currentTarget) return;
        if (animationState() === "closed") completeExit();
      }}
      class={cn(
        toastVariants({
          type: toastType(),
          variant: variant(),
        }),
        local.closeButton && "pr-8",
        animationClasses(),
        local.class,
        toast().class,
        classes().toast,
        classes()[toastType()],
        invert() &&
          "bg-foreground text-background **:data-[slot=toast-description]:text-background/80 **:data-[slot=toast-close]:text-background/80",
      )}
      style={toastStyle()}
    >
      <Show
        when={toast().jsx}
        fallback={
          <ToastBody
            toast={toast()}
            icons={local.icons}
            closeButton={local.closeButton}
            closeButtonAriaLabel={local.closeButtonAriaLabel}
            classes={classes()}
            descriptionClass={
              toast().descriptionClass ?? local.descriptionClass
            }
            actionButtonStyle={local.actionButtonStyle}
            cancelButtonStyle={local.cancelButtonStyle}
            onClose={close}
          />
        }
      >
        {toast().jsx}
      </Show>
    </li>
  );
}

/** 默认内容布局：图标 / 文案 / 操作 / 关闭按钮（依次排布，各自独立） */
function ToastBody(props: {
  toast: ToastT;
  icons?: ToastIcons;
  closeButton: boolean;
  closeButtonAriaLabel?: string;
  classes: ToastClassnames;
  descriptionClass?: string;
  actionButtonStyle?: JSX.CSSProperties;
  cancelButtonStyle?: JSX.CSSProperties;
  onClose: () => void;
}) {
  return (
    <>
      <ToastIcon
        toast={props.toast}
        icons={props.icons}
        classes={props.classes}
      />
      <ToastContent
        toast={props.toast}
        classes={props.classes}
        descriptionClass={props.descriptionClass}
      />
      <ToastActions
        toast={props.toast}
        classes={props.classes}
        actionButtonStyle={props.actionButtonStyle}
        cancelButtonStyle={props.cancelButtonStyle}
        onClose={props.onClose}
      />
      <Show when={isCloseButtonVisible(props.toast, props.closeButton)}>
        <ToastCloseButton
          ariaLabel={props.closeButtonAriaLabel}
          class={props.classes.closeButton}
          icon={props.icons?.close}
          onClose={props.onClose}
        />
      </Show>
    </>
  );
}

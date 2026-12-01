import { Show, createEffect, createSignal, omit } from "solid-js";
import type { DialogSurfaceProps } from "./DialogSurface.types";
import { DialogPortal } from "../DialogPortal";
import { DialogOverlay } from "../DialogOverlay";
import { DialogContentContext } from "../DialogContent/DialogContent.context";
import { useDialogContext } from "../Dialog";
import { callEventHandler, dataBoolean } from "~/utils";
import { useDialogFocus } from "./useDialogFocus";

/** 没有触发 animationend 时的兜底卸载延迟（与 usePresence 保持一致） */
const EXIT_FALLBACK_MS = 300;

export function DialogSurface(props: DialogSurfaceProps) {
  const { show, open, setShow } = useDialogContext();
  // children 是响应式的：函数 children（DialogContent/SheetContent 用它注入
  // 真实内容）每次渲染都要重新求值。不要缓存第一次结果，否则条件/列表
  // children 会被永久冻结在首帧（Solid 1 的一次性 children 语义）。
  const renderChildren = () =>
    typeof props.children === "function" ? props.children() : props.children;

  const others = omit(
    props,
    "role",
    "dismissOnOverlayClick",
    "overlayClass",
    "class",
    "children",
    "onKeyDown",
    "onAnimationEnd",
  );

  const { handleKeyDown } = useDialogFocus(open);

  const [titleID, setTitleID] = createSignal<string>();
  const [descriptionID, setDescriptionID] = createSignal<string>();
  const contentContext = { setTitleID, setDescriptionID };
  let surfaceRef: HTMLElement | undefined;

  // 打开时把焦点移进浮层，否则键盘/读屏用户仍停在触发按钮上，
  // 拿不到"对话框已打开"的上下文（Drawer 同样处理）。
  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) return;
      const frame = requestAnimationFrame(() => {
        // 内容里已经有 autofocus / 用户主动聚焦的控件时不要抢焦点：
        // 否则打开对话框会打断用户正在输入的字段。
        if (
          surfaceRef?.contains(document.activeElement) ||
          surfaceRef?.querySelector("[autofocus]")
        ) {
          return;
        }
        surfaceRef?.focus({ preventScroll: true });
      });
      return () => cancelAnimationFrame(frame);
    },
  );

  // 不能只依赖 animationend：motion-reduce:animate-none、自定义 class 覆盖动画、
  // 或忘记引入 keyframes 时，close 后节点会永久挂载，overlay 一直拦截点击。
  createEffect(
    () => ({ open: open(), show: show() }),
    (state) => {
      if (state.open || !state.show) return;
      const timer = setTimeout(() => setShow(false), EXIT_FALLBACK_MS);
      return () => clearTimeout(timer);
    },
  );

  return (
    <Show when={show()}>
      <DialogContentContext value={contentContext}>
        <DialogPortal>
          <div
            role="presentation"
            class="fixed inset-0 select-none"
            aria-hidden="true"
          />
          <DialogOverlay
            {...(props.dismissOnOverlayClick === undefined
              ? {}
              : { dismissOnOverlayClick: props.dismissOnOverlayClick })}
            class={props.overlayClass}
          />
          <span data-type="inside" class="sr-only" aria-hidden="true" />
          {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: role 为 dialog/alertdialog，二者都支持 aria-labelledby/aria-describedby */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: surface 是 dialog 角色容器，键盘由焦点陷阱与内部控件处理 */}
          <div
            ref={(el) => {
              surfaceRef = el;
            }}
            role={props.role ?? "dialog"}
            // 模态对话框要让辅助技术知道浮层之外的内容不可交互
            aria-modal="true"
            tabindex={-1}
            data-dialog-surface=""
            data-open={dataBoolean(open())}
            class={[props.class]}
            aria-labelledby={titleID()}
            aria-describedby={descriptionID()}
            onKeyDown={(event) => {
              callEventHandler(props.onKeyDown, event);
              if (!event.defaultPrevented) handleKeyDown(event);
            }}
            onAnimationEnd={(event) => {
              // 用户回调先执行；preventDefault 表示用户自行接管动画结束行为。
              callEventHandler(props.onAnimationEnd, event);
              if (event.defaultPrevented) return;
              // 只认 surface 自己播放的退场动画，子元素的 animationend 不卸载整层。
              if (event.target !== event.currentTarget) return;
              if (open()) return;
              setShow(false);
            }}
            {...others}
          >
            {renderChildren()}
          </div>
          <span data-type="inside" class="sr-only" aria-hidden="true" />
        </DialogPortal>
      </DialogContentContext>
    </Show>
  );
}

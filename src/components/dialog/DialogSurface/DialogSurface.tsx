import { Show, createEffect, createSignal, omit } from "solid-js";
import type { DialogSurfaceProps } from "./DialogSurface.types";
import { DialogPortal } from "../DialogPortal";
import { DialogOverlay } from "../DialogOverlay";
import { DialogContentContext } from "../DialogContent/DialogContent.context";
import { useDialogContext } from "../Dialog";
import { callEventHandler, dataBoolean } from "~/utils";
import { useFocusTrap } from "~/hooks";

export function DialogSurface(props: DialogSurfaceProps) {
  const { show, open, setSurface, hasExternalOverlay } = useDialogContext();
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

  // 焦点陷阱与背景 inert 跟随“真正卸载”的 show，而不是 open：退场动画期间
  // surface 仍可见、aria-modal 仍成立，不能让焦点在 open=false 的瞬间就归还、
  // 背景提前恢复可交互（否则退场动画期间用户能点到遮罩下的按钮）。
  const { handleKeyDown } = useFocusTrap(show, { inertBackground: true });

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

  return (
    <Show when={show()}>
      <DialogContentContext value={contentContext}>
        <DialogPortal>
          <div
            role="presentation"
            class="fixed inset-0 select-none"
            aria-hidden="true"
          />
          <Show when={!hasExternalOverlay()}>
            <DialogOverlay
              internal
              {...(props.dismissOnOverlayClick === undefined
                ? {}
                : { dismissOnOverlayClick: props.dismissOnOverlayClick })}
              class={props.overlayClass}
            />
          </Show>
          <span data-type="inside" class="sr-only" aria-hidden="true" />
          {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: role 为 dialog/alertdialog，二者都支持 aria-labelledby/aria-describedby */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: surface 是 dialog 角色容器，键盘由焦点陷阱与内部控件处理 */}
          <div
            ref={(el) => {
              surfaceRef = el;
              setSurface(el);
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
              // 退场卸载由 usePresence 监听 animationend 处理；这里只组合用户回调。
              callEventHandler(props.onAnimationEnd, event);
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

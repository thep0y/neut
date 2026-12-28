import {
  createEffect,
  createMemo,
  createSignal,
  omit,
  Show,
  untrack,
} from "solid-js";
import { Portal } from "@solidjs/web";
import { useSelectContent } from "./useSelectContent";
import { useSelectKeyboard } from "./useSelectKeyboard";
import { useSelectScrollActive } from "./useSelectScrollActive";
import { useEscapeLayer, useOutsidePress } from "~/hooks";
import { ScrollArrows } from "~/components/scroll-arrows";
import type { SelectContentProps } from "./SelectContent.types";
import { cn, createRefEffect } from "~/utils";
import { getAlignment, getSide } from "~/lib";

export function SelectContent(props: SelectContentProps) {
  const {
    ctx,
    pos,
    placement,
    aligned,
    maxHeight,
    isVisible,
    animationState,
    contentElement,
    setContentElement,
  } = useSelectContent(() => props);

  useEscapeLayer({
    enabled: () => ctx.open() && !ctx.disabled(),
    onEscape: (event) => ctx.close("escape-key", event),
  });

  const rest = omit(
    props,
    "side",
    "align",
    "sideOffset",
    "alignOffset",
    "alignItemWithTrigger",
    "placement",
    "collisionPadding",
    "deferItems",
    "class",
    "style",
    "children",
    "id",
  );

  /**
   * 对外的定位状态：`data-side` 在“选中项对齐”时是 `none`（对齐 Base UI），
   * 其余时候是最终 placement 拆出来的物理 side/align。
   */
  const dataAttrs = createMemo(() => ({
    "data-placement": placement(),
    "data-side": aligned() ? "none" : getSide(placement()),
    "data-align": aligned()
      ? undefined
      : (getAlignment(placement()) ?? "center"),
  }));

  /**
   * 选项是否挂载。
   *
   * `deferItems` 模式下**首次打开**才挂载（挂载后保持）：日历这类场景会在页面上
   * 同时存在多个下拉，年份各 200+ 项，若一开始就全部挂载，初始渲染与后续
   * 打开下拉时的布局/测量都会被大量节点拖慢。
   *
   * 不能在挂载后用 setTimeout 预热：一个页面上多个年份下拉会同时批量注册
   * 上千个 option，Solid 的 flush 和 Select 的投影会在计时器里阻塞主线程，
   * 直接触发浏览器的 "setTimeout handler took 100ms+" 告警。工作应等到用户
   * 真正打开下拉时再做。
   */
  // deferItems 只读一次作为初始种子：它决定首次渲染是否挂载选项，父级后续
  // 改 default 不应重置已挂载的选项树；用 untrack 声明一次性快照。
  const [itemsMounted, setItemsMounted] = createSignal(
    untrack(() => !props.deferItems),
  );

  createEffect(
    () => ({
      defer: !!props.deferItems,
      open: ctx.open(),
    }),
    ({ defer, open }) => {
      if (!defer || !open) return;
      setItemsMounted(true);
    },
  );

  const { onKeyDown } = useSelectKeyboard(ctx);

  // 点击外部关闭：捕获阶段只关闭，不阻断事件传播。
  useOutsidePress({
    enabled: () => ctx.open(),
    isOutside: (event) => {
      const target = event.target as Node;
      return (
        !ctx.reference()?.contains(target) && !ctx.floating()?.contains(target)
      );
    },
    onOutside: (event) => ctx.setOpen(false, "outside-press", event),
  });

  // 打开时把键盘事件绑到 document，这样不需要抢 focus 也能用方向键
  createEffect(
    () => ({ open: ctx.open(), disabled: ctx.disabled() }),
    ({ open: openState, disabled }) => {
      if (!openState || disabled) return;
      document.addEventListener("keydown", onKeyDown);
      return () => document.removeEventListener("keydown", onKeyDown);
    },
  );

  useSelectScrollActive(ctx, contentElement);

  // 关闭态默认卸载整个 Portal，避免 200 项年份下拉在关闭后仍常驻整棵选项树。
  // SelectValue 的已选 label 由 labelCache 保留（unregisterItem 不删缓存）；
  // 只有显式 deferItems 保留"首次挂载后常驻"的预热语义。
  // 传了 items 时关闭态可卸载选项；没传 items 时需要保留挂载来维持已注册 label。
  const canUnmount = () => ctx.itemsProvided() && !props.deferItems;

  return (
    <Show when={ctx.open() || !canUnmount()}>
      <Portal>
        {/*
        外层：只负责定位（position:fixed 来自 floatingStyles），不参与动画。
        它的 transform 专门用来做 translate(x,y) 定位——如果内层的 zoom-in-95
        动画也放在这一层，两者会互相冲突（细节见 SelectContent.utils.ts 顶部
        的注释）。

        默认关闭态直接卸载 Portal（canUnmount）；deferItems 时保留常驻，
        用 visibility/pointer-events 隐藏。SelectItem 在 useSelectItem 的
        createEffect 里向 ctx 注册/更新 item 元数据（onSettled 只负责卸载时
        注销），关闭卸载后 ctx.items 会清空，但 labelCache 仍保留最近一次
        注册的 label，SelectValue 不会退回原始 value。
      */}
        <div
          data-slot="select-content"
          {...dataAttrs()}
          ref={createRefEffect((el) => {
            ctx.setFloating(el);
            // 元素卸载时清空 ctx.floating()，避免后续读到已从 DOM 摘除的
            // 僵尸节点（Solid 的 ref 回调只在创建时触发一次，不会自动在
            // 卸载时传 undefined）。

            return () => ctx.setFloating(undefined);
          })}
          style={{
            ...pos.floatingStyles(),
            "z-index": 1000,
            opacity: isVisible() && pos.isPositioned() ? 1 : 0,
            "pointer-events": isVisible() ? "auto" : "none",
            visibility: isVisible() ? "visible" : "hidden",
          }}
        >
          {/*
            内层：真正的视觉样式 + overflow:auto 滚动 + 进出场动画。
            position: relative 是为了让它成为内部所有选项的 offsetParent——
            "选中项对齐"这套定位策略要用 offsetTop 算选项在列表里的位置，
            这个值必须相对"真正会滚动的这个元素"才准确，不能让它被外层
            （不滚动）抢走 offsetParent 的身份。
          */}
          <div
            ref={setContentElement}
            id={ctx.contentId}
            role="listbox"
            aria-labelledby={ctx.reference()?.id ?? ctx.triggerId}
            data-state={animationState()}
            {...dataAttrs()}
            style={{
              position: "relative",
              width: pos.matchWidth() ? `${pos.matchWidth()}px` : undefined,
              "max-height": maxHeight() ? `${maxHeight()}px` : undefined,
              overflow: "auto",
              ...(typeof props.style === "object" ? props.style : undefined),
            }}
            class={cn(
              "min-w-36 max-w-[calc(100vw-1rem)] overscroll-contain",
              "no-scrollbar [&::-webkit-scrollbar]:hidden",
              "rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100",
              // 只保留入场动画，没有退场动画：关闭瞬间外层直接 visibility:hidden，
              // data-state 也立即切回 closed，没有退场动画阶段，自然不会出现
              // 选中项变更时"面板先跳一下再消失"的问题。duration-100（100ms）
              // 比默认的 150ms 更短——下拉菜单这种高频交互的组件，动画应该比
              // tooltip 更快、更利落。
              "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
              props.class,
            )}
            {...rest}
          >
            {/* deferItems 模式下选项在首次打开后挂载并保持。 */}
            {props.deferItems && !itemsMounted() ? null : props.children}
          </div>
          <ScrollArrows
            target={contentElement}
            upClass="rounded-t-lg"
            downClass="rounded-b-lg"
          />
        </div>
      </Portal>
    </Show>
  );
}

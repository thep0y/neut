import {
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  omit,
  untrack,
} from "solid-js";
import { Portal } from "@solidjs/web";
import { useSelectContent } from "./useSelectContent";
import { useEscapeLayer, useOutsidePress } from "~/hooks";
import { ScrollArrows } from "~/components/scroll-arrows";
import type { SelectContentProps } from "./SelectContent.types";
import { clsx, createRefEffect } from "~/utils";
import { createTypeahead } from "~/utils/typeahead";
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
    onEscape: () => ctx.close(),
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
   * `deferItems` 模式下首次打开才挂载（挂载后保持）：日历这类场景会在页面上
   * 同时存在多个下拉，年份各 200+ 项，若一开始就全部挂载，初始渲染与后续
   * 打开下拉时的布局/测量都会被大量节点拖慢。首次打开的一次性成本可接受，
   * 之后复用同一批节点，翻月/选年都不会重建。
   */
  const [itemsMounted, setItemsMounted] = createSignal(
    !props.deferItems || untrack(ctx.open),
  );

  createEffect(
    () => ctx.open(),
    (open) => {
      if (open) setItemsMounted(true);
    },
  );

  // 延后到下一个任务预挂载选项：把首次打开的一次性挂载成本挪出首帧/点击
  // handler，用户真正点开下拉时只剩定位与动画。
  createEffect(
    () => ({
      defer: !!props.deferItems,
      mounted: itemsMounted(),
      open: ctx.open(),
    }),
    ({ defer, mounted, open }) => {
      if (!defer || mounted || open) return;
      const timer = window.setTimeout(() => setItemsMounted(true), 0);
      return () => window.clearTimeout(timer);
    },
  );

  const enabledItems = createMemo(() => ctx.items.filter((it) => !it.disabled));

  const typeahead = createTypeahead({
    candidates: () =>
      enabledItems().map((item, index) => ({
        id: String(index),
        label: item.label,
      })),
    activeId: () => {
      const index = enabledItems().findIndex(
        (item) => item.value === ctx.activeValue(),
      );
      return index === -1 ? undefined : String(index);
    },
    onMatch: (id) => {
      ctx.setActiveValue(enabledItems()[Number(id)].value);
    },
  });
  onSettled(() => typeahead.dispose);
  createEffect(
    () => ctx.open(),
    (open) => {
      if (!open) typeahead.reset();
    },
  );

  const moveActive = (dir: 1 | -1) => {
    const list = enabledItems();
    if (list.length === 0) return;
    const currentIndex = list.findIndex((it) => it.value === ctx.activeValue());
    // 没有高亮时 ArrowDown 从第一项开始，ArrowUp 从最后一项开始；
    // 直接用 -1 + (-1) 会得到 len-2，跳过最后一项。
    const nextIndex =
      currentIndex === -1
        ? dir === 1
          ? 0
          : list.length - 1
        : (currentIndex + dir + list.length) % list.length;
    ctx.setActiveValue(list[nextIndex].value);
  };

  const moveActiveTo = (index: number) => {
    const list = enabledItems();
    if (list.length === 0) return;
    const clamped = Math.max(0, Math.min(index, list.length - 1));
    ctx.setActiveValue(list[clamped].value);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        moveActive(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        moveActive(-1);
        break;
      case "Home":
        e.preventDefault();
        moveActiveTo(0);
        break;
      case "End":
        e.preventDefault();
        moveActiveTo(enabledItems().length - 1);
        break;
      case "PageDown":
        e.preventDefault();
        moveActiveTo(
          enabledItems().findIndex((item) => item.value === ctx.activeValue()) +
            10,
        );
        break;
      case "PageUp":
        e.preventDefault();
        moveActiveTo(
          enabledItems().findIndex((item) => item.value === ctx.activeValue()) -
            10,
        );
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (
          ctx.activeValue() !== undefined &&
          enabledItems().some((it) => it.value === ctx.activeValue())
        ) {
          ctx.selectValue(ctx.activeValue()!);
        }
        break;
      case "Tab":
        ctx.setOpen(false);
        break;
      default:
        // 可打印字符：typeahead 跳转（忽略带修饰键的组合键与输入法组合）。
        if (
          e.key.length === 1 &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          !e.isComposing
        ) {
          e.preventDefault();
          typeahead.handle(e.key);
        }
    }
  };

  // 点击外部关闭：捕获阶段只关闭，不阻断事件传播。
  useOutsidePress({
    enabled: () => ctx.open(),
    isOutside: (event) => {
      const target = event.target as Node;
      return (
        !ctx.reference()?.contains(target) && !ctx.floating()?.contains(target)
      );
    },
    onOutside: () => ctx.setOpen(false),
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

  // 高亮项变化时自动滚动到可见区域
  // 高亮项滚入视野时只调整列表自身 scrollTop；scrollIntoView 会连带滚动页面。
  createEffect(
    () => ({ active: ctx.activeValue(), el: contentElement() }),
    ({ active, el }) => {
      if (!active || !el) return;
      const option = el.querySelector<HTMLElement>(
        `[data-value="${CSS.escape(String(active))}"]`,
      );
      if (!option) return;

      const top = option.offsetTop;
      const bottom = top + option.offsetHeight;
      const viewTop = el.scrollTop;
      const viewBottom = viewTop + el.clientHeight;
      if (top < viewTop) {
        el.scrollTop = top;
      } else if (bottom > viewBottom) {
        el.scrollTop = bottom - el.clientHeight;
      }
    },
  );

  return (
    <Portal>
      {/*
        外层：只负责定位（position:fixed 来自 floatingStyles），不参与动画。
        它的 transform 专门用来做 translate(x,y) 定位——如果内层的 zoom-in-95
        动画也放在这一层，两者会互相冲突（细节见 SelectContent.utils.ts 顶部
        的注释）。

        关闭时不再卸载整个 Portal，而是用 visibility/pointer-events 隐藏：
        SelectItem 通过 onSettled 向 ctx 注册 item 元数据，如果关闭时把子节点
        卸载掉，ctx.items 会被清空，SelectValue 就无法再用 item.label 渲染
        已选值。让子节点持续挂载，items 的注册生命周期才和 SelectContent
        本身一致；隐藏只是视觉/交互上的关闭，不影响数据。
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
          aria-labelledby={ctx.triggerId}
          data-state={animationState()}
          {...dataAttrs()}
          style={{
            position: "relative",
            width: pos.middlewareData().matchWidth?.width
              ? `${pos.middlewareData().matchWidth?.width}px`
              : undefined,
            "max-height": maxHeight() ? `${maxHeight()}px` : undefined,
            overflow: "auto",
            ...(typeof props.style === "object" ? props.style : undefined),
          }}
          class={clsx(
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
  );
}

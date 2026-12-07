import { createEffect, createSignal, Show, omit, createMemo } from "solid-js";
import { callEventHandler, cn } from "~/utils";
import { useAccordionContext } from "../Accordion/Accordion.context";
import { useAccordionItemContext } from "../AccordionItem/AccordionItem.context";
import type { AccordionContentProps } from "./AccordionContent.types";
import s from "./AccordionContent.styles";

export const AccordionContent = (props: AccordionContentProps) => {
  const ctx = useAccordionContext("AccordionContent");
  const { triggerId, open, contentId } =
    useAccordionItemContext("AccordionContent");

  const others = omit(
    props,
    "hiddenUntilFound",
    "keepMounted",
    "class",
    "children",
    "style",
    "id",
    "onAnimationEnd",
  );

  const keepMounted = () => props.keepMounted ?? ctx.keepMounted();
  const hiddenUntilFound = () =>
    props.hiddenUntilFound ?? ctx.hiddenUntilFound();
  // hidden=until-found 需要内容留在 DOM 里，关闭时由浏览器隐藏。
  const keepContent = () => keepMounted() || hiddenUntilFound();

  /**
   * 控制 DOM 是否存在的"在场"状态。
   *
   * 用 memo 派生而不是用 effect 回写信号：open 变化时若由 effect 补写 mounted，
   * 下游会先看到"新 open + 旧 mounted"（Solid 2 报 EFFECT_RELAY_TEAR）。
   *
   * 语义：
   * - open / keepContent 为真时立即在场；
   * - 关闭后保留上一帧的在场态，直到退场动画结束（animationDone 置真）；
   * - 再次打开时由下面的小 effect 复位 animationDone，供下一次关闭使用。
   */
  const [animationDone, setAnimationDone] = createSignal(false);
  const mounted = createMemo<boolean>((previous) => {
    if (open() || keepContent()) return true;
    return !!previous && !animationDone();
  });
  // 记录测量到的真实高度
  const [panelHeight, setPanelHeight] = createSignal<number | null>(null);

  let contentRef: HTMLDivElement | undefined;
  let panelRef: HTMLDivElement | undefined;

  // Solid 会把 hidden 的字符串值归一成布尔属性，until-found 必须手写。
  const applyHidden = (
    el: HTMLDivElement,
    isOpen: boolean,
    untilFound: boolean,
  ) => {
    if (isOpen) {
      el.removeAttribute("hidden");
    } else if (untilFound) {
      el.setAttribute("hidden", "until-found");
    } else {
      el.setAttribute("hidden", "");
    }
  };

  // open / hiddenUntilFound / 挂载态任一变化都要同步 hidden 属性。
  // 这三个读都放进 compute，effect 阶段只做 DOM 写入。
  createEffect(
    () => ({
      mounted: mounted(),
      open: open(),
      hiddenUntilFound: hiddenUntilFound(),
    }),
    (state) => {
      if (!state.mounted) return;
      // mounted 为 true 时 Show 已渲染出 panel，ref 必定就绪
      applyHidden(panelRef!, state.open, state.hiddenUntilFound);
    },
  );

  // 每次打开都复位"退场动画已结束"标记，下一次关闭才能再次保留内容。
  createEffect(
    () => open() || keepContent(),
    (visible) => {
      if (visible) setAnimationDone(false);
    },
  );

  // 挂载后测量真实高度（写入 --accordion-panel-height 供动画使用）。
  createEffect(
    () => mounted(),
    (isMounted) => {
      if (isMounted && contentRef) setPanelHeight(contentRef.scrollHeight);
    },
  );

  const handleAnimationEnd = (e: AnimationEvent) => {
    // 用户回调先执行；preventDefault 表示用户自行接管动画结束后的行为。
    callEventHandler(props.onAnimationEnd, e);
    if (e.defaultPrevented) return;
    if (!open() && e.animationName === "accordion-up" && !keepContent()) {
      // 只标记退场结束，mounted memo 会据此把内容卸载。
      // 已测量高度保留下来：再次打开时若面板没有真正卸载（同一批次内重新打开），
      // 可以直接沿用该值，避免回落到 auto 再触发一次测量。
      setAnimationDone(true);
    }
  };

  return (
    <Show when={mounted()}>
      <div
        ref={(el) => {
          panelRef = el;
          applyHidden(el, open(), hiddenUntilFound());
        }}
        id={contentId}
        role="region"
        aria-labelledby={triggerId}
        class={s.content}
        data-slot="accordion-content"
        data-orientation={ctx.orientation}
        data-open={open() ? "true" : "false"}
        style={{
          ...props.style,
          "--accordion-panel-height":
            panelHeight() !== null ? `${panelHeight()}px` : "auto",
        }}
        onAnimationEnd={handleAnimationEnd}
        {...others}
      >
        <div
          ref={(el) => {
            contentRef = el;
          }}
          class={[cn(s.wrapper, props.class)]}
        >
          {props.children}
        </div>
      </div>
    </Show>
  );
};

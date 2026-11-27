import {
  createEffect,
  createSignal,
  Show,
  untrack,
  omit,
  createMemo,
} from "solid-js";
import { clsx } from "~/utils";
import { useAccordionContext } from "../Accordion/Accordion.context";
import { useAccordionItemContext } from "../AccordionItem/AccordionItem.context";
import type { AccordionContentProps } from "./AccordionContent.types";
import s from "./AccordionContent.styles";

export const AccordionContent = (props: AccordionContentProps) => {
  const ctx = useAccordionContext();
  const { triggerId, open, contentId } = useAccordionItemContext();

  const others = createMemo(() => ({
    ...omit(
      props,
      "hiddenUntilFound",
      "keepMounted",
      "class",
      "children",
      "style",
    ),
  }));

  const keepMounted = () => props.keepMounted ?? ctx.keepMounted();
  const hiddenUntilFound = () =>
    props.hiddenUntilFound ?? ctx.hiddenUntilFound();
  // hidden=until-found 需要内容留在 DOM 里，关闭时由浏览器隐藏。
  const keepContent = () => keepMounted() || hiddenUntilFound();

  // 控制 DOM 是否存在，用untrack避免追踪open变化
  const [mounted, setMounted] = createSignal(
    untrack(() => open() || keepContent()),
  );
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

  // 打开时把内容留在 DOM 里，收起动画才有时间播放。
  createEffect(
    () => open(),
    (isOpen) => {
      if (isOpen) setMounted(true);
    },
  );

  // keepMounted 可能在挂载后才变为 true，同样需要把内容留在 DOM 里。
  createEffect(
    () => keepContent(),
    (keep) => {
      if (keep) setMounted(true);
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
    if (!open() && e.animationName === "accordion-up" && !keepContent()) {
      setMounted(false);
      setPanelHeight(null);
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
          "--accordion-panel-height":
            panelHeight() !== null ? `${panelHeight()}px` : "auto",
        }}
        onAnimationEnd={handleAnimationEnd}
        {...others()}
      >
        <div
          ref={(el) => {
            contentRef = el;
          }}
          class={[clsx(s.wrapper, props.class)]}
        >
          {props.children}
        </div>
      </div>
    </Show>
  );
};

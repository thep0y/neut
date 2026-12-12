import { createEffect, onSettled, untrack, type Accessor } from "solid-js";

/** 会让界面「让位」的键盘滚动键 */
const NAV_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "End",
  "Home",
  "PageDown",
  "PageUp",
  " ",
]);

export interface MessageScrollerEffectsOptions {
  content: Accessor<HTMLElement | undefined>;
  viewport: Accessor<HTMLElement | undefined>;
  spacer: Accessor<HTMLElement | undefined>;
  optionDeps: () => unknown;
  handleContentChange: () => void;
  handleResize: () => void;
  syncAfterScroll: () => void;
  releaseFollow: () => void;
  ensureVisibilityObserver: () => void;
  dispose: () => void;
}

/**
 * 内容/视口观察器的接线与清理。
 *
 * compute 显式读取 helper 会用的响应式来源，保证重跑条件与拆分前一致；
 * 命令式监听器放在 apply（未跟踪）里，解绑由 apply 返回。
 */
export function useMessageScrollerEffects(
  options: MessageScrollerEffectsOptions,
): void {
  // 内容观察：初次定位 / prepend 保位 / 新回合锚定 / 跟随 / 尺寸。
  createEffect(
    () => ({
      root: options.content(),
      spacer: options.spacer(),
      options: options.optionDeps(),
    }),
    ({ root }) => {
      if (!root) return;

      untrack(options.handleContentChange);

      const mutation =
        typeof MutationObserver !== "undefined"
          ? new MutationObserver(() => options.handleContentChange())
          : null;
      mutation?.observe(root, { childList: true });

      // 已有行切换 scrollAnchor（dataset 变化）也要重新锚定
      const anchorMutation =
        typeof MutationObserver !== "undefined"
          ? new MutationObserver(() => options.handleContentChange())
          : null;
      anchorMutation?.observe(root, {
        attributes: true,
        attributeFilter: ["data-scroll-anchor"],
        subtree: true,
      });

      let frame = 0;
      const resize =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              window.cancelAnimationFrame(frame);
              frame = window.requestAnimationFrame(options.handleResize);
            })
          : null;
      resize?.observe(root);

      return () => {
        mutation?.disconnect();
        anchorMutation?.disconnect();
        resize?.disconnect();
        window.cancelAnimationFrame(frame);
      };
    },
  );

  // 视口：scroll / 用户滚动意图 / 尺寸。
  createEffect(
    () => ({
      vp: options.viewport(),
      content: options.content(),
      spacer: options.spacer(),
      options: options.optionDeps(),
    }),
    ({ vp }) => {
      if (!vp) return;
      untrack(options.ensureVisibilityObserver);

      let scrollFrame = 0;
      // 一帧内可能触发几十次 scroll；同步 commitState/capturePrependAnchor
      // 会反复读布局。合并到下一帧，只处理最后一次。
      const onScroll = () => {
        if (scrollFrame !== 0) return;
        scrollFrame = window.requestAnimationFrame(() => {
          scrollFrame = 0;
          options.syncAfterScroll();
        });
      };
      const onIntent = () => options.releaseFollow();
      const onKeyDown = (event: KeyboardEvent) => {
        if (NAV_KEYS.has(event.key)) options.releaseFollow();
      };
      vp.addEventListener("scroll", onScroll, { passive: true });
      vp.addEventListener("wheel", onIntent, { passive: true });
      vp.addEventListener("touchmove", onIntent, { passive: true });
      vp.addEventListener("keydown", onKeyDown);

      let frame = 0;
      const resize =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              window.cancelAnimationFrame(frame);
              frame = window.requestAnimationFrame(options.handleResize);
            })
          : null;
      resize?.observe(vp);

      return () => {
        vp.removeEventListener("scroll", onScroll);
        vp.removeEventListener("wheel", onIntent);
        vp.removeEventListener("touchmove", onIntent);
        vp.removeEventListener("keydown", onKeyDown);
        resize?.disconnect();
        window.cancelAnimationFrame(frame);
        window.cancelAnimationFrame(scrollFrame);
      };
    },
  );

  // 引擎级清理：组件卸载时撤销排队帧、计时器与观察器（setup 只有 teardown，故直接返回）
  onSettled(() => options.dispose);
}

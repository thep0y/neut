import { Show, createSignal, omit } from "solid-js";
import { usePresence } from "~/hooks";
import type { CollapsibleContentProps } from "./CollapsibleContent.types";
import { useCollapsibleContext } from "../Collapsible";

export const CollapsibleContent = (props: CollapsibleContentProps) => {
  const { open, contentId, keepMounted } = useCollapsibleContext();
  // 条目级覆盖根默认值；两者都为 false 时关闭走退场动画后卸载。
  const keep = () => props.keepMounted ?? keepMounted();
  const [contentElement, setContentElement] = createSignal<HTMLElement>();
  const mounted = usePresence({
    visible: open,
    element: contentElement,
    // 没有自定义 CSS 动画时不要为不存在的退场白等 300ms；有 data-state=closed
    // 的 animation 时才由 animationend 收尾。
    skipWhenNoAnimation: true,
  });

  const others = omit(props, "children", "keepMounted", "id");

  return (
    <Show when={mounted() || keep()}>
      <div
        ref={setContentElement}
        data-slot="collapsible-content"
        id={contentId}
        data-state={open() ? "open" : "closed"}
        data-open={open() ? "" : undefined}
        data-closed={open() ? undefined : ""}
        // keepMounted 关闭时立即 hidden；正常退场期间保持可见，让 CSS 播放。
        hidden={!open() && !!keep()}
        {...others}
      >
        {props.children}
      </div>
    </Show>
  );
};

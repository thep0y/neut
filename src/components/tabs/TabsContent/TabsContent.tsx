import { createUniqueId, onSettled, Show, omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { useTabsContext } from "../Tabs/Tabs.context";
import type { TabsContentProps } from "./TabsContent.types";
import type { JSX } from "@solidjs/web";

export const TabsContent = (props: TabsContentProps) => {
  const others = createMemo(() => ({
    ...omit(props, "value", "forceMount", "class", "style"),
  }));
  const ctx = useTabsContext();

  const id = createUniqueId();
  const contentId = `tabs-content-${id}`;

  onSettled(() => {
    ctx.setContentId(props.value, contentId);
    return () => ctx.setContentId(props.value, undefined);
  });

  const selected = () => ctx.isSelected(props.value);
  const mounted = () => selected() || !!props.forceMount;

  // flex-1 的 display:flex 会覆盖 UA 的 [hidden] 规则,forceMount 隐藏必须显式 display:none
  const style = (): JSX.CSSProperties | undefined => {
    if (selected() || !props.forceMount) return props.style;
    return { ...props.style, display: "none" };
  };

  return (
    <Show when={mounted()}>
      <div
        id={contentId}
        role="tabpanel"
        data-slot="tabs-content"
        aria-labelledby={ctx.getTriggerId(props.value)}
        tabindex="0"
        data-active={selected() ? "" : null}
        class={[clsx("flex-1 text-sm outline-none", props.class)]}
        {...others()}
        hidden={!selected() && !!props.forceMount}
        style={style()}
      />
    </Show>
  );
};

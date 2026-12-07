import { Show, omit } from "solid-js";
import type { CollapsibleContentProps } from "./CollapsibleContent.types";
import { useCollapsibleContext } from "../Collapsible";

export const CollapsibleContent = (props: CollapsibleContentProps) => {
  const { open, contentId, keepMounted } = useCollapsibleContext();
  // 条目级覆盖根默认值；两者都为 false 时关闭即卸载。
  const keep = () => props.keepMounted ?? keepMounted();

  const others = omit(props, "children", "keepMounted", "id");

  return (
    <Show when={open() || keep()}>
      <div
        data-slot="collapsible-content"
        id={contentId}
        data-state={open() ? "open" : "closed"}
        hidden={!open()}
        {...others}
      >
        {props.children}
      </div>
    </Show>
  );
};

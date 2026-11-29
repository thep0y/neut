import { Show, omit, createMemo } from "solid-js";
import type { CollapsibleContentProps } from "./CollapsibleContent.types";
import { useCollapsibleContext } from "../Collapsible";

export const CollapsibleContent = (props: CollapsibleContentProps) => {
  const { open, contentId } = useCollapsibleContext();

  const others = createMemo(() => ({ ...omit(props, "children") }));

  return (
    <Show when={open()}>
      <div data-slot="collapsible-content" id={contentId} {...others()}>
        {props.children}
      </div>
    </Show>
  );
};

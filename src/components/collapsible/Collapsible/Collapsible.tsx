import { createMemo, createSignal, omit } from "solid-js";
import type { CollapsibleProps } from "./Collapsible.types";
import { CollapsibleContext } from "./Collapsible.context";

export const Collapsible = (props: CollapsibleProps) => {
  const others = omit(props, "defaultOpen", "open", "onOpenChange", "children");

  const [internalOpen, setInternalOpen] = createSignal(
    props.defaultOpen || false,
  );

  const open = createMemo(() =>
    props.open === undefined ? internalOpen() : props.open,
  );

  return (
    <div data-slot="collapsible" data-open={(open() === undefined ? undefined : typeof open() === "boolean" ? (open() ? "true" : "false") : open())} {...others}>
      <CollapsibleContext
        value={{
          open,
          setInternalOpen,
          onOpenChange: props.onOpenChange,
        }}
      >
        {props.children}
      </CollapsibleContext>
    </div>
  );
};

import { dataBoolean } from "~/utils";
import { createMemo, createSignal, omit } from "solid-js";
import type { CollapsibleProps } from "./Collapsible.types";
import { CollapsibleContext } from "./Collapsible.context";

export const Collapsible = (props: CollapsibleProps) => {
  const others = createMemo(() => ({
    ...omit(props, "defaultOpen", "open", "onOpenChange", "children"),
  }));

  const [internalOpen, setInternalOpen] = createSignal(
    props.defaultOpen || false,
  );

  const open = createMemo(() =>
    props.open === undefined ? internalOpen() : props.open,
  );

  return (
    <div data-slot="collapsible" data-open={dataBoolean(open())} {...others()}>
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

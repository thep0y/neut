import { createUniqueId, omit, onSettled } from "solid-js";
import { cn } from "~/utils";
import type { ComponentProps } from "@solidjs/web";
import { usePopoverContext } from "../Popover";

export function PopoverDescription(props: ComponentProps<"div">) {
  const { setDescriptionId } = usePopoverContext("PopoverDescription");
  const rest = omit(props, "class", "children", "id");
  const id = props.id || `popover-description-${createUniqueId()}`;

  onSettled(() => {
    setDescriptionId(id);
    return () => setDescriptionId(undefined);
  });

  return (
    <div
      id={id}
      data-slot="popover-description"
      class={cn("text-muted-foreground", props.class)}
      {...rest}
    >
      {props.children}
    </div>
  );
}

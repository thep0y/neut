import { omit } from "solid-js";
import { Separator, type SeparatorProps } from "~/components/separator";
import { cn } from "~/utils";
import type { DropdownMenuSeparatorProps } from "./DropdownMenuSeparator.types";

export function DropdownMenuSeparator(props: DropdownMenuSeparatorProps) {
  const orientation = () => props.orientation ?? "horizontal";
  const rest = omit(props, "class", "orientation");

  return (
    <Separator
      {...(rest as SeparatorProps)}
      data-slot="dropdown-menu-separator"
      orientation={orientation()}
      role="separator"
      class={cn("-mx-1 my-1", props.class)}
    />
  );
}

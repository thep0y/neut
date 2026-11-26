import { omit } from "solid-js";
import { Separator, type SeparatorProps } from "~/components/separator";
import { clsx, mergeDefaults } from "~/utils";
import type { DropdownMenuSeparatorProps } from "./DropdownMenuSeparator.types";

export function DropdownMenuSeparator(props: DropdownMenuSeparatorProps) {
  const merged = mergeDefaults({ orientation: "horizontal" } as const, props);
  const rest = omit(merged, "class", "orientation");

  return (
    <Separator
      {...(rest as SeparatorProps)}
      data-slot="dropdown-menu-separator"
      orientation={merged.orientation}
      role="separator"
      aria-orientation={merged.orientation}
      class={clsx("-mx-1 my-1", merged.class)}
    />
  );
}

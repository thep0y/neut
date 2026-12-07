import { omit } from "solid-js";
import { cn } from "~/utils";
import type { SheetHeaderProps } from "../sheet.types";

export function SheetHeader(props: SheetHeaderProps) {
  const others = omit(props, "class", "children");
  return (
    <div
      {...others}
      data-slot="sheet-header"
      class={[cn("flex flex-col gap-1.5 p-4", props.class)]}
    >
      {props.children}
    </div>
  );
}

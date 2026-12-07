import { omit } from "solid-js";
import { cn } from "~/utils";
import type { SheetFooterProps } from "../sheet.types";

export function SheetFooter(props: SheetFooterProps) {
  const others = omit(props, "class", "children");
  return (
    <div
      {...others}
      data-slot="sheet-footer"
      class={[cn("mt-auto flex flex-col gap-2 p-4", props.class)]}
    >
      {props.children}
    </div>
  );
}

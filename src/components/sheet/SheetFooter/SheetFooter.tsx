import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { SheetFooterProps } from "../sheet.types";

export function SheetFooter(props: SheetFooterProps) {
  const others = createMemo(() => ({ ...omit(props, "class") }));
  return (
    <div
      {...others()}
      data-slot="sheet-footer"
      class={[clsx("mt-auto flex flex-col gap-2 p-4", props.class)]}
    />
  );
}

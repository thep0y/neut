import { Show, omit, createMemo } from "solid-js";
import { clsx, mergeDefaults } from "~/utils";
import { DialogSurface } from "~/components/dialog";
import { SheetClose } from "../SheetClose";
import { closeClasses, contentBase, sideClasses } from "./SheetContent.styles";
import type { SheetContentProps } from "../sheet.types";

/**
 * Sheet 面板:复用 DialogSurface(Portal/Overlay/滚动锁定/挂载动画/ARIA),
 * 通过 `data-side` + 方向类实现贴边与滑入滑出。
 */
export const SheetContent = (props: SheetContentProps) => {
  const merged = mergeDefaults(
    { side: "right" as const, showCloseButton: true },
    props,
  );

  const others = createMemo(() => ({
    ...omit(merged, "side", "showCloseButton", "class", "children"),
  }));

  return (
    <DialogSurface
      {...others()}
      role="dialog"
      data-slot="sheet-content"
      data-side={merged.side}
      class={[clsx(contentBase, sideClasses(merged.side), merged.class)]}
      children={() => [
        merged.children,
        <Show when={merged.showCloseButton}>
          <SheetClose class={closeClasses(merged.side)} />
        </Show>,
      ]}
    />
  );
};

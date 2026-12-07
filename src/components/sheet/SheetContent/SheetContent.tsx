import { Show, omit } from "solid-js";
import { cn } from "~/utils";
import { DialogSurface } from "~/components/dialog";
import { SheetClose } from "../SheetClose";
import { closeClasses, contentBase, sideClasses } from "./SheetContent.styles";
import type { SheetContentProps } from "../sheet.types";

/**
 * Sheet 面板:复用 DialogSurface(Portal/Overlay/滚动锁定/挂载动画/ARIA),
 * 通过 `data-side` + 方向类实现贴边与滑入滑出。
 */
export const SheetContent = (props: SheetContentProps) => {
  // 显式 undefined 不能被 merge 当成默认值覆盖；用 ?? 归一。
  const side = () => props.side ?? "right";
  const showCloseButton = () => props.showCloseButton ?? true;

  const others = omit(props, "side", "showCloseButton", "class", "children");

  return (
    <DialogSurface
      {...others}
      role="dialog"
      data-slot="sheet-content"
      data-side={side()}
      class={[cn(contentBase, sideClasses(side()), props.class)]}
      children={() => [
        props.children,
        <Show when={showCloseButton()}>
          <SheetClose class={closeClasses(side())} />
        </Show>,
      ]}
    />
  );
};

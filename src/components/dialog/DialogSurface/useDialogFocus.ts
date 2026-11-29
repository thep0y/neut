import type { Accessor } from "solid-js";
import { useFocusTrap } from "~/hooks/useFocusTrap";

/** Dialog 的焦点边界：Tab 循环 + 关闭时还原打开前焦点。 */
export function useDialogFocus(open: Accessor<boolean>) {
  return useFocusTrap(open);
}

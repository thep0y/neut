/**
 * 所有会 Portal 到 body 的浮层内容槽位。
 *
 * Popover/Drawer 判断“点击是否发生在嵌套浮层里”时必须基于同一份列表；
 * 两处各自维护容易在新增浮层时漏掉，导致点一下二级浮层就把父层关掉。
 */
const NESTED_FLOATING_SLOTS = [
  "select-content",
  "combobox-content",
  "dropdown-menu-content",
  "dropdown-menu-sub-content",
  "context-menu-content",
  "context-menu-sub-content",
  "popover-content",
  "hover-card-content",
  "tooltip-content",
] as const;

const ALL_FLOATING_SLOTS = [
  ...NESTED_FLOATING_SLOTS,
  "dialog-content",
  "alert-dialog-content",
  "sheet-content",
  "drawer-popup",
] as const;

const toSelector = (slots: readonly string[]) =>
  slots.map((slot) => `[data-slot="${slot}"]`).join(",");

/** 父浮层内部再打开的二级浮层；不含 Dialog/Sheet/Drawer 这类独立根浮层。 */
export const NESTED_FLOATING_CONTENT_SELECTOR = toSelector(
  NESTED_FLOATING_SLOTS,
);

/** 所有根浮层与二级浮层，供 Drawer 识别“点击发生在任何子浮层里”。 */
export const FLOATING_CONTENT_SELECTOR = toSelector(ALL_FLOATING_SLOTS);

/** 事件目标是否落在指定浮层集合里；默认使用全部浮层。 */
export function isInsideFloatingLayer(
  target: EventTarget | null,
  selector = FLOATING_CONTENT_SELECTOR,
): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest(selector) !== null;
}

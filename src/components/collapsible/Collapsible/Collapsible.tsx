import {
  createMemo,
  createSignal,
  createUniqueId,
  omit,
  untrack,
} from "solid-js";
import type { CollapsibleProps } from "./Collapsible.types";
import { CollapsibleContext } from "./Collapsible.context";

export const Collapsible = (props: CollapsibleProps) => {
  const others = omit(
    props,
    "defaultOpen",
    "open",
    "onOpenChange",
    "keepMounted",
    "children",
  );

  // defaultOpen 只读一次作为初始值：untrack 声明一次性快照，
  // 父级后续改 default 不覆盖本地开关状态（setter 覆盖成本地状态）。
  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => props.defaultOpen || false),
  );

  const open = createMemo(() =>
    props.open === undefined ? internalOpen() : props.open,
  );
  const contentId = `collapsible-content-${createUniqueId()}`;
  const keepMounted = () => !!props.keepMounted;

  // 受控判定与仓库统一约定一致：open !== undefined 即受控，只回调不写内部状态。
  const setOpen = (next: boolean) => {
    if (props.open === undefined) setInternalOpen(next);
    props.onOpenChange?.(next);
  };

  return (
    <div
      data-slot="collapsible"
      data-state={open() ? "open" : "closed"}
      data-open={open() ? "" : undefined}
      data-closed={open() ? undefined : ""}
      {...others}
    >
      <CollapsibleContext value={{ open, setOpen, contentId, keepMounted }}>
        {props.children}
      </CollapsibleContext>
    </div>
  );
};

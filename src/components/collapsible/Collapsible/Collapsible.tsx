import { dataBoolean } from "~/utils";
import { createMemo, createSignal, createUniqueId, omit } from "solid-js";
import type { CollapsibleProps } from "./Collapsible.types";
import { CollapsibleContext } from "./Collapsible.context";

export const Collapsible = (props: CollapsibleProps) => {
  const others = omit(props, "defaultOpen", "open", "onOpenChange", "children");

  // defaultOpen 用 writable derived signal：默认值可派生，setter 覆盖成本地状态。
  const [internalOpen, setInternalOpen] = createSignal(
    () => props.defaultOpen || false,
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
    <div data-slot="collapsible" data-open={dataBoolean(open())} {...others}>
      <CollapsibleContext value={{ open, setOpen, contentId, keepMounted }}>
        {props.children}
      </CollapsibleContext>
    </div>
  );
};

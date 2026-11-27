import { dataBoolean } from "~/utils";
import { createMemo, createSignal, omit, untrack } from "solid-js";
import type { CollapsibleProps } from "./Collapsible.types";
import { CollapsibleContext } from "./Collapsible.context";

export const Collapsible = (props: CollapsibleProps) => {
  const others = createMemo(() => ({
    ...omit(props, "defaultOpen", "open", "onOpenChange", "children"),
  }));

  // defaultOpen 只是初始值：untrack 表示这次读取是一次性快照，
  // 之后 props.defaultOpen 变化不应重置用户已经切换过的状态。
  const [internalOpen, setInternalOpen] = createSignal(
    untrack(() => props.defaultOpen || false),
  );

  const open = createMemo(() =>
    props.open === undefined ? internalOpen() : props.open,
  );

  return (
    <div data-slot="collapsible" data-open={dataBoolean(open())} {...others()}>
      <CollapsibleContext
        value={{
          open,
          setInternalOpen,
          // 用 getter 读取，父组件替换回调时消费者能拿到最新函数
          get onOpenChange() {
            return props.onOpenChange;
          },
        }}
      >
        {props.children}
      </CollapsibleContext>
    </div>
  );
};

import { createEffect, createUniqueId, omit } from "solid-js";
import { cn } from "~/utils";
import type { ComponentProps } from "@solidjs/web";
import { usePopoverContext } from "../Popover";

export function PopoverTitle(props: ComponentProps<"div">) {
  const { setTitleId } = usePopoverContext("PopoverTitle");
  const rest = omit(props, "class", "children", "id");
  // 未传 id 时生成稳定兜底值；传入的 id 变化时 DOM 与 aria-labelledby 都要跟随，
  // 因此用 accessor 延迟读取 props.id，而不是在组件体里读一次。
  const generatedId = `popover-title-${createUniqueId()}`;
  const id = () => props.id || generatedId;

  // id 变化或组件卸载时同步 ctx：cleanup 会在下一次 apply 前和卸载时清掉旧 id。
  createEffect(
    () => id(),
    (value) => {
      setTitleId(value);
      return () => setTitleId(undefined);
    },
  );

  return (
    <div
      id={id()}
      data-slot="popover-title"
      class={cn("font-medium", props.class)}
      {...rest}
    >
      {props.children}
    </div>
  );
}

import { omit, createMemo } from "solid-js";
import type { SelectGroupProps } from "./SelectGroup.types";
import { clsx } from "~/utils";

/**
 * SelectGroup：把若干 SelectItem 包成 role="group" 的 div（listbox 的合法子节点）。
 *
 * 必须像同目录的其它部件一样透传 `class` 与其余属性：
 * 此前实现只渲染 `{props.children}`，调用方传的 class、data-* 全被静默丢弃。
 */
export function SelectGroup(props: SelectGroupProps) {
  const others = createMemo(() => ({ ...omit(props, "class", "children") }));

  return (
    <div
      data-slot="select-group"
      role="group"
      class={[clsx(props.class)]}
      {...others()}
    >
      {props.children}
    </div>
  );
}

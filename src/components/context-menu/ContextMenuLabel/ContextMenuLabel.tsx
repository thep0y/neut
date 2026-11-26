import {
  createUniqueId,
  onCleanup,
  onSettled,
  useContext,
  omit,
} from "solid-js";
import { clsx } from "~/utils";
import { ContextMenuGroupContext } from "../context-menu.context";
import { contextMenuLabelClass } from "../context-menu.styles";
import type { ContextMenuLabelProps } from "./ContextMenuLabel.types";

/**
 * 分组标题。挂载时把自身 id 注册给父级 `<ContextMenuGroup>`,
 * 由后者写到 `aria-labelledby` 上。
 */
export function ContextMenuLabel(props: ContextMenuLabelProps) {
  // Label 允许不套 Group；只有存在 Group 时才登记 label id
  const group = useContext(ContextMenuGroupContext);
  const rest = omit(props, "class", "children", "inset");
  const id = `context-menu-label-${createUniqueId()}`;

  onSettled(() => {
    group?.setLabelId(id);
    onCleanup(() => group?.setLabelId(undefined));
  });

  return (
    <div
      id={id}
      data-slot="context-menu-label"
      data-inset={props.inset ? "" : undefined}
      class={clsx(contextMenuLabelClass, props.class)}
      {...rest}
    >
      {props.children}
    </div>
  );
}

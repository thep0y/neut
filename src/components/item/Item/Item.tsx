import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ItemProps } from "./Item.types";
import { itemVariants } from "./Item.styles";
import { dynamic, type ValidComponent } from "@solidjs/web";

const INTERACTIVE_COMPONENTS = new Set(["a", "button"]);

export const Item = <T extends ValidComponent = "div">(props: ItemProps<T>) => {
  const variant = () => props.variant ?? "ghost";
  const size = () => props.size ?? "sm";
  const others = omit(props, "component", "variant", "size", "class");
  const Component = dynamic(
    () => (props.component as ValidComponent | undefined) ?? "div",
  );
  const role = () =>
    props.role ??
    (INTERACTIVE_COMPONENTS.has(String(props.component ?? "div"))
      ? undefined
      : "listitem");

  return (
    <Component
      data-slot="item"
      // 子部件样式用 group-data-[size=…]/item 与 group-data-[variant=…]/item 选择，
      // 因此这两个状态必须真的写到元素上（否则那几条响应式样式永远不会生效）
      data-variant={variant()}
      data-size={size()}
      class={[
        cn(itemVariants({ variant: variant(), size: size() }), props.class),
      ]}
      {...others}
      role={role()}
    />
  );
};

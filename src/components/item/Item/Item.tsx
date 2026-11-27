import { omit, createMemo, merge } from "solid-js";
import { clsx } from "~/utils";
import type { ItemProps } from "./Item.types";
import { itemVariants } from "./Item.styles";
import { dynamic, type ValidComponent } from "@solidjs/web";

export const Item = <T extends ValidComponent = "div">(props: ItemProps<T>) => {
  const merged = merge(
    { variant: "ghost", size: "sm", component: "div" } as const,
    props,
  );

  const others = createMemo(() => ({
    ...omit(merged, "component", "variant", "size", "class"),
  }));
  const Component = dynamic(() => merged.component as ValidComponent);

  return (
    <Component
      data-slot="item"
      // 子部件样式用 group-data-[size=…]/item 与 group-data-[variant=…]/item 选择，
      // 因此这两个状态必须真的写到元素上（否则那几条响应式样式永远不会生效）
      data-variant={merged.variant}
      data-size={merged.size}
      class={[
        clsx(
          itemVariants({ variant: merged.variant, size: merged.size }),
          merged.class,
        ),
      ]}
      {...others()}
    />
  );
};

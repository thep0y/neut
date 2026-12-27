import { omit } from "solid-js";
import { cn } from "~/utils";
import type { ItemSeparatorProps } from "./ItemSeparator.types";
import { Separator } from "~/components/separator";

export const ItemSeparator = (props: ItemSeparatorProps) => {
  const others = omit(props, "class", "decorative");

  return (
    <Separator
      data-slot="item-separator"
      orientation="horizontal"
      // 列表语义只允许 listitem 子项；条目间的分隔线默认作为装饰（role=none），
      // 需要读屏语义时调用方可以显式传 decorative={false} 恢复 separator 角色。
      decorative={props.decorative ?? true}
      class={[cn("my-2", props.class)]}
      {...others}
    />
  );
};

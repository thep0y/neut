import { omit, createMemo, merge } from "solid-js";
import { clsx } from "~/utils";
import type { ItemMediaProps } from "./ItemMedia.types";
import { itemMediaVariants } from "./ItemMedia.styles";

export const ItemMedia = (props: ItemMediaProps) => {
  const merged = merge({ variant: "ghost" } as const, props);

  const others = createMemo(() => ({ ...omit(merged, "variant", "class") }));

  return (
    <div
      data-slot="item-media"
      data-variant={merged.variant}
      class={[
        clsx(itemMediaVariants({ variant: merged.variant }), merged.class),
      ]}
      {...others()}
    />
  );
};

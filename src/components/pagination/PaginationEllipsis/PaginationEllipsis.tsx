import { omit, createMemo } from "solid-js";
import type { PaginationEllipsisProps } from "./PaginationEllipsis.types";
import { clsx } from "~/utils";
import { Ellipsis } from "@lucide/solid";

export const PaginationEllipsis = (props: PaginationEllipsisProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <span
      aria-hidden="true"
      data-slot="pagination-ellipsis"
      class={[
        clsx(
          "flex size-8 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
          props.class,
        ),
      ]}
      {...others()}
    >
      <Ellipsis />
      <span class="sr-only">More pages</span>
    </span>
  );
};

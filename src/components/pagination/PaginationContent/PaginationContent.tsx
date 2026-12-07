import { omit } from "solid-js";
import type { PaginationContentProps } from "./PaginationContent.types";
import { cn } from "~/utils";

export const PaginationContent = (props: PaginationContentProps) => {
  const others = omit(props, "class", "children");

  return (
    <ul
      data-slot="pagination-content"
      class={[cn("flex items-center gap-0.5", props.class)]}
      {...others}
    >
      {props.children}
    </ul>
  );
};

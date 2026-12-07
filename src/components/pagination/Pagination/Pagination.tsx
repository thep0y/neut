import { omit } from "solid-js";
import type { PaginationProps } from "./Pagination.types";
import { cn } from "~/utils";

export const Pagination = (props: PaginationProps) => {
  const others = omit(props, "class", "children");

  return (
    <nav
      aria-label="pagination"
      data-slot="pagination"
      class={[cn("mx-auto flex w-full justify-center", props.class)]}
      {...others}
    >
      {props.children}
    </nav>
  );
};

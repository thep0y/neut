import { omit, createMemo } from "solid-js";
import type { PaginationProps } from "./Pagination.types";
import { clsx } from "~/utils";

export const Pagination = (props: PaginationProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <nav
      aria-label="pagination"
      data-slot="pagination"
      class={[clsx("mx-auto flex w-full justify-center", props.class)]}
      {...others()}
    />
  );
};

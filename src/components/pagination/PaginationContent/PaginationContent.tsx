import { omit } from "solid-js";
import type { PaginationContentProps } from "./PaginationContent.types";
import { clsx } from "~/utils";

export const PaginationContent = (props: PaginationContentProps) => {
  const others = omit(props, "class");

  return (
    <ul
      data-slot="pagination-content"
      class={[clsx("flex items-center gap-0.5", props.class)]}
      {...others}
    />
  );
};

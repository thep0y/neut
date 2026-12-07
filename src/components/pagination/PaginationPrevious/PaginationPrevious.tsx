import { omit } from "solid-js";
import type { PaginationPreviousProps } from "./PaginationPrevious.types";
import { PaginationLink } from "../PaginationLink";
import { cn } from "~/utils";
import { ChevronLeft } from "@lucide/solid";

export const PaginationPrevious = (props: PaginationPreviousProps) => {
  const text = () => props.text ?? "Previous";

  const others = omit(props, "text", "class");

  return (
    <PaginationLink
      aria-label="Go to previous page"
      size="md"
      class={[cn("pl-1.5!", props.class)]}
      {...others}
    >
      <ChevronLeft data-icon="inline-start" class="cn-rtl-flip" />
      <span class="hidden sm:block">{text()}</span>
    </PaginationLink>
  );
};

import { omit } from "solid-js";
import type { PaginationNextProps } from "./PaginationNext.types";
import { PaginationLink } from "../PaginationLink";
import { cn } from "~/utils";
import { ChevronRight } from "@lucide/solid";

export const PaginationNext = (props: PaginationNextProps) => {
  const text = () => props.text ?? "Next";

  const others = omit(props, "text", "class");

  return (
    <PaginationLink
      aria-label="Go to next page"
      size="md"
      class={[cn("pr-1.5!", props.class)]}
      {...others}
    >
      <span class="hidden sm:block">{text()}</span>
      <ChevronRight data-icon="inline-end" class="cn-rtl-flip" />
    </PaginationLink>
  );
};

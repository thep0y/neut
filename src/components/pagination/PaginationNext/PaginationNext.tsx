import { omit, createMemo } from "solid-js";
import type { PaginationNextProps } from "./PaginationNext.types";
import { PaginationLink } from "../PaginationLink";
import { clsx, mergeDefaults } from "~/utils";
import { ChevronRight } from "@lucide/solid";

export const PaginationNext = (props: PaginationNextProps) => {
  const merged = mergeDefaults({ text: "Next" }, props);

  const others = createMemo(() => ({ ...omit(merged, "text", "class") }));

  return (
    <PaginationLink
      aria-label="Go to next page"
      size="md"
      class={[clsx("pr-1.5!", merged.class)]}
      {...others()}
    >
      <span class="hidden sm:block">{merged.text}</span>
      <ChevronRight data-icon="inline-end" class="cn-rtl-flip" />
    </PaginationLink>
  );
};

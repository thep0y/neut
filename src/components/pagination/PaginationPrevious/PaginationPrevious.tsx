import { omit, createMemo } from "solid-js";
import type { PaginationPreviousProps } from "./PaginationPrevious.types";
import { PaginationLink } from "../PaginationLink";
import { clsx, mergeDefaults } from "~/utils";
import { ChevronLeft } from "@lucide/solid";

export const PaginationPrevious = (props: PaginationPreviousProps) => {
  const merged = mergeDefaults({ text: "Previous" }, props);

  const others = createMemo(() => ({ ...omit(merged, "text", "class") }));

  return (
    <PaginationLink
      aria-label="Go to previous page"
      size="md"
      class={[clsx("pl-1.5!", merged.class)]}
      {...others()}
    >
      <ChevronLeft data-icon="inline-start" class="cn-rtl-flip" />
      <span class="hidden sm:block">{merged.text}</span>
    </PaginationLink>
  );
};

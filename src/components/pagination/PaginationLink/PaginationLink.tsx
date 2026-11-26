import { omit } from "solid-js";
import type { PaginationLinkProps } from "./PaginationLink.types";
import { clsx, mergeDefaults } from "~/utils";
import { Button } from "~/components/button";

export const PaginationLink = (props: PaginationLinkProps) => {
  const merged = mergeDefaults({ size: "md" } as const, props);

  const others = omit(merged, "size", "isActive", "class", "page", "children");

  return (
    <Button
      component="a"
      variant={merged.isActive ? "outline" : "ghost"}
      size={merged.size}
      aria-current={merged.isActive ? "page" : undefined}
      data-slot="pagination-link"
      data-active={
        merged.isActive === undefined
          ? undefined
          : merged.isActive
            ? "true"
            : "false"
      }
      class={[clsx(merged.class)]}
      icon={merged.page}
      aria-label={
        merged.page !== undefined && !merged.children
          ? `Page ${merged.page}`
          : undefined
      }
      {...(others as any)}
    >
      {merged.page === undefined && merged.children}
    </Button>
  );
};

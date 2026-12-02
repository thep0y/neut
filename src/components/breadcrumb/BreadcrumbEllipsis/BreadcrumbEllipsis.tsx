import { omit } from "solid-js";
import type { BreadcrumbEllipsisProps } from "./BreadcrumbEllipsis.types";
import { classes } from "./BreadcrumbEllipsis.styles";
import { cn } from "~/utils";
import { Ellipsis } from "@lucide/solid";

export const BreadcrumbEllipsis = (props: BreadcrumbEllipsisProps) => {
  const others = omit(props, "class");

  return (
    <span
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      class={[cn(classes, props.class)]}
      {...others}
    >
      <Ellipsis />
      <span class="sr-only">More</span>
    </span>
  );
};

import { omit } from "solid-js";
import type { BreadcrumbItemProps } from "./BreadcrumbItem.types";
import { cn } from "~/utils";
import { classes } from "./BreadcrumbItem.styles";

export const BreadcrumbItem = (props: BreadcrumbItemProps) => {
  const others = omit(props, "class", "children");

  return (
    <li
      data-slot="breadcrumb-item"
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </li>
  );
};

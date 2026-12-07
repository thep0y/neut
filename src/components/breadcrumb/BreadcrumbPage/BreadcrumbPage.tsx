import { omit } from "solid-js";
import type { BreadcrumbPageProps } from "./BreadcrumbPage.types";
import { classes } from "./BreadcrumbPage.styles";
import { cn } from "~/utils";

export const BreadcrumbPage = (props: BreadcrumbPageProps) => {
  const others = omit(props, "class", "children");

  return (
    <span
      role="link"
      data-slot="breadcrumb-page"
      aria-disabled="true"
      aria-current="page"
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </span>
  );
};

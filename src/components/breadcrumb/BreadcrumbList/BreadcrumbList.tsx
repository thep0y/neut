import { omit } from "solid-js";
import type { BreadcrumbListProps } from "./BreadcrumbList.types";
import { cn } from "~/utils";
import { classes } from "./BreadcrumbList.styles";

export const BreadcrumbList = (props: BreadcrumbListProps) => {
  const others = omit(props, "class");

  return (
    <ol
      data-slot="breadcrumb-list"
      class={[cn(classes, props.class)]}
      {...others}
    />
  );
};

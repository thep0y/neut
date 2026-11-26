import { omit, createMemo } from "solid-js";
import type { BreadcrumbItemProps } from "./BreadcrumbItem.types";
import { clsx } from "~/utils";
import { classes } from "./BreadcrumbItem.styles";

export const BreadcrumbItem = (props: BreadcrumbItemProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <li
      data-slot="breadcrumb-item"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};

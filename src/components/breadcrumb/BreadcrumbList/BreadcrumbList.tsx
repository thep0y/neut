import { omit, createMemo } from "solid-js";
import type { BreadcrumbListProps } from "./BreadcrumbList.types";
import { clsx } from "~/utils";
import { classes } from "./BreadcrumbList.styles";

export const BreadcrumbList = (props: BreadcrumbListProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <ol
      data-slot="breadcrumb-list"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};

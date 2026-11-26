import { omit, createMemo } from "solid-js";
import type { BreadcrumbPageProps } from "./BreadcrumbPage.types";
import { classes } from "./BreadcrumbPage.styles";
import { clsx } from "~/utils";

export const BreadcrumbPage = (props: BreadcrumbPageProps) => {
  const others = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <span
      role="link"
      data-slot="breadcrumb-page"
      tabindex={0}
      aria-disabled="true"
      aria-current="page"
      class={[clsx(classes, props.class)]}
      {...others()}
    />
  );
};

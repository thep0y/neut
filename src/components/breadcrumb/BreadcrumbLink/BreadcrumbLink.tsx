import { omit, createMemo, merge } from "solid-js";
import { Dynamic, type ValidComponent } from "@solidjs/web";
import type {
  BreadcrumbLinkProps,
  ResolvedBreadcrumbLinkProps,
} from "./BreadcrumbLink.types";
import { clsx } from "~/utils";
import { classes } from "./BreadcrumbLink.styles";

export const BreadcrumbLink = <T extends ValidComponent = "a">(
  props: BreadcrumbLinkProps<T>,
) => {
  const merged = merge(
    { component: "a" as ValidComponent } as const,
    props as ResolvedBreadcrumbLinkProps,
  );

  const others = createMemo(() => ({
    ...omit(merged, "component", "href", "class"),
  }));

  return (
    <Dynamic
      component={merged.component}
      href={merged.href}
      data-slot="breadcrumb-link"
      class={[clsx(classes, merged.class)]}
      {...others()}
    />
  );
};

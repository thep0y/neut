import { omit, createMemo, merge } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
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
  const Component = dynamic(() => merged.component as ValidComponent);

  return (
    <Component
      href={merged.href}
      data-slot="breadcrumb-link"
      class={[clsx(classes, merged.class)]}
      {...others()}
    />
  );
};

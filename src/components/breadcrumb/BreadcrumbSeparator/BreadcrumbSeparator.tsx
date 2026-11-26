import { Show, omit, createMemo } from "solid-js";
import type { BreadcrumbSeparatorProps } from "./BreadcrumbSeparator.types";
import { classes } from "./BreadcrumbSeparator.styles";
import { clsx } from "~/utils";
import { ChevronRight } from "@lucide/solid";

export const BreadcrumbSeparator = (props: BreadcrumbSeparatorProps) => {
  const others = createMemo(() => ({ ...omit(props, "class", "children") }));

  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      class={[clsx(classes, props.class)]}
      {...others()}
    >
      <Show
        when={props.children}
        fallback={<ChevronRight class="cn-rtl-flip" />}
      >
        {props.children}
      </Show>
    </li>
  );
};

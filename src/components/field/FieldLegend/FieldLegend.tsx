import { omit } from "solid-js";
import { cn } from "~/utils";
import type { FieldLegendProps } from "./FieldLegend.types";

export const FieldLegend = (props: FieldLegendProps) => {
  const variant = () => props.variant ?? "legend";

  const others = omit(props, "variant", "class", "children");

  return (
    <legend
      data-slot="field-legend"
      data-variant={variant()}
      class={[
        cn(
          "mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </legend>
  );
};

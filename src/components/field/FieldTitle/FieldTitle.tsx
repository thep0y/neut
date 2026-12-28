import { omit } from "solid-js";
import { cn } from "~/utils";
import type { FieldTitleProps } from "./FieldTitle.types";

export const FieldTitle = (props: FieldTitleProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="field-label"
      class={[
        cn(
          "flex w-fit items-center gap-2 text-sm font-medium group-data-[disabled=true]/field:opacity-50 group-has-disabled/field:opacity-50",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </div>
  );
};

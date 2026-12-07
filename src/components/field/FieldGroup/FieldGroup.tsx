import { omit } from "solid-js";
import { cn } from "~/utils";
import type { FieldGroupProps } from "./FieldGroup.types";

export const FieldGroup = (props: FieldGroupProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="field-group"
      class={[
        cn(
          "group/field-group @container/field-group flex w-full flex-col gap-5 data-[slot=checkbox-group]:gap-3 *:data-[slot=field-group]:gap-4",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </div>
  );
};

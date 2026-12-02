import { omit } from "solid-js";
import type { FieldSetProps } from "./FieldSet.types";
import { cn } from "~/utils";

export const FieldSet = (props: FieldSetProps) => {
  const others = omit(props, "class");

  return (
    <fieldset
      data-slot="field-set"
      class={[
        cn(
          "flex flex-col gap-4 has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3",
          props.class,
        ),
      ]}
      {...others}
    />
  );
};

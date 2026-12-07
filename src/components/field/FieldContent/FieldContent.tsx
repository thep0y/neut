import { omit } from "solid-js";
import { cn } from "~/utils";
import type { FieldContentProps } from "./FieldContent.types";

export const FieldContent = (props: FieldContentProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="field-content"
      class={[
        cn(
          "group/field-content flex flex-1 flex-col gap-0.5 leading-snug",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </div>
  );
};

import { createEffect, createUniqueId, omit } from "solid-js";
import { cn } from "~/utils";
import type { FieldDescriptionProps } from "./FieldDescription.types";
import { useOptionalFieldContext } from "../Field/Field.context";

export const FieldDescription = (props: FieldDescriptionProps) => {
  const field = useOptionalFieldContext();
  const generatedId = createUniqueId();
  const id = () => (typeof props.id === "string" ? props.id : generatedId);
  const others = omit(props, "class", "children", "id");

  createEffect(
    () => id(),
    (next) => {
      field?.registerDescription(next);
      return () => field?.registerDescription(undefined);
    },
  );

  return (
    <p
      id={id()}
      data-slot="field-description"
      class={[
        cn(
          "text-left text-sm leading-normal font-normal text-muted-foreground group-has-data-horizontal/field:text-balance [[data-variant=legend]+&]:-mt-1.5",
          "last:mt-0 nth-last-2:-mt-1",
          "[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </p>
  );
};

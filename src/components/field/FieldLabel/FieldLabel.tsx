import { createEffect, createUniqueId, omit } from "solid-js";
import { cn } from "~/utils";
import type { FieldLabelProps } from "./FieldLabel.types";
import { Label } from "~/components/label";
import { useOptionalFieldContext } from "../Field/Field.context";

export const FieldLabel = (props: FieldLabelProps) => {
  const field = useOptionalFieldContext();
  const generatedId = createUniqueId();
  const id = () => (typeof props.id === "string" ? props.id : generatedId);
  const others = omit(props, "class", "id", "for");

  createEffect(
    () => id(),
    (next) => {
      field?.registerLabel(next);
      return () => field?.registerLabel(undefined);
    },
  );

  return (
    <Label
      id={id()}
      for={props.for ?? field?.controlId()}
      data-slot="field-label"
      class={[
        cn(
          "group/field-label peer/field-label flex w-fit gap-2 leading-snug group-data-[disabled=true]/field:opacity-50 group-has-disabled/field:opacity-50 has-data-checked:border-primary/30 has-data-checked:bg-primary/5 has-[>[data-slot=field]]:rounded-lg has-[>[data-slot=field]]:border *:data-[slot=field]:p-2.5 dark:has-data-checked:border-primary/20 dark:has-data-checked:bg-primary/10",
          "has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col",
          props.class,
        ),
      ]}
      {...others}
    />
  );
};

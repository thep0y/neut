import {
  children,
  createEffect,
  createUniqueId,
  For,
  Show,
  omit,
} from "solid-js";
import { cn } from "~/utils";
import type { FieldErrorProps } from "./FieldError.types";
import { useOptionalFieldContext } from "../Field/Field.context";

export const FieldError = (props: FieldErrorProps) => {
  const field = useOptionalFieldContext();
  const generatedId = createUniqueId();
  const id = () => (typeof props.id === "string" ? props.id : generatedId);
  const others = omit(props, "errors", "class", "children", "id");

  const resolved = children(() => {
    if (props.children) return props.children;

    if (!props.errors?.length) return null;

    const uniqueErrors = [
      ...new Map(props.errors.map((error) => [error?.message, error])).values(),
    ];

    if (uniqueErrors?.length === 1) {
      return uniqueErrors[0]?.message;
    }

    return (
      <ul class="ml-4 flex list-disc flex-col gap-1">
        <For each={uniqueErrors}>
          {(error) => (
            <Show when={error?.message} keyed>
              {(message) => <li>{message}</li>}
            </Show>
          )}
        </For>
      </ul>
    );
  });

  createEffect(
    () => (resolved() ? id() : undefined),
    (next) => {
      field?.registerError(next);
      return () => field?.registerError(undefined);
    },
  );

  return (
    <Show when={resolved()}>
      <div
        id={id()}
        role="alert"
        data-slot="field-error"
        class={[cn("text-sm font-normal text-destructive", props.class)]}
        {...others}
      >
        {resolved()}
      </div>
    </Show>
  );
};

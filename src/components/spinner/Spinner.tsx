import { LoaderCircle } from "@lucide/solid";
import { omit } from "solid-js";
import { clsx } from "~/utils";
import { classes } from "./Spinner.styles";
import type { SpinnerProps } from "./Spinner.types";

export const Spinner = (props: SpinnerProps) => {
  const others = omit(props, "class");

  return (
    <LoaderCircle
      class={clsx(classes, props.class)}
      role="status"
      aria-label="Loading"
      {...(others as any)}
    />
  );
};

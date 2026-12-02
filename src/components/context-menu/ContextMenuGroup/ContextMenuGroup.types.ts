import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";

export type ContextMenuGroupProps = Omit<HTMLAttributes<"div">, "children"> & {
  children?: JSX.Element;
};

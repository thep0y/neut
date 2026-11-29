import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";

export type ContextMenuLabelProps = Omit<HTMLAttributes<"div">, "children"> & {
  children?: JSX.Element;
  inset?: boolean;
};

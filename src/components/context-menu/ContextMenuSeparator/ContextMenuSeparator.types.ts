import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";

export type ContextMenuSeparatorProps = Omit<
  HTMLAttributes<"div">,
  "children"
> & {
  children?: JSX.Element;
  orientation?: "horizontal" | "vertical";
};

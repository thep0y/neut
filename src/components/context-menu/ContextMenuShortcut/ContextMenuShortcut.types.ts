import type { JSX } from "@solidjs/web";
import type { HTMLAttributes } from "~/types";

export type ContextMenuShortcutProps = Omit<
  HTMLAttributes<"span">,
  "children"
> & { children?: JSX.Element };

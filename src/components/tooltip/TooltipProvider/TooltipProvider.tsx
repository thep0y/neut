import { createMemo } from "solid-js";
import { TooltipProviderContext } from "./TooltipProvider.context";
import type {
  TooltipProviderContextValue,
  TooltipProviderProps,
} from "./TooltipProvider.types";
import type { JSX } from "@solidjs/web";

export function TooltipProvider(props: TooltipProviderProps): JSX.Element {
  const delay = createMemo(() => props.delay ?? 700);
  const closeDelay = createMemo(() => props.closeDelay ?? 150);

  const ctx: TooltipProviderContextValue = { delay, closeDelay };

  return (
    <TooltipProviderContext value={ctx}>
      {props.children}
    </TooltipProviderContext>
  );
}

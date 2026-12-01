import type { Accessor, Setter } from "solid-js";
import { createRequiredContext } from "~/utils/context";
import type { ScrollMetrics } from "./ScrollArea.types";

interface ScrollAreaContextValue {
  hovering: Accessor<boolean>;
  viewportRef: () => HTMLDivElement | undefined;
  dragging: Accessor<"vertical" | "horizontal" | null>;
  setDragging: Setter<"vertical" | "horizontal" | null>;
  vertical: Accessor<ScrollMetrics>;
  horizontal: Accessor<ScrollMetrics>;
  /** 视口元素的 id，供 scrollbar 的 aria-controls 引用 */
  viewportId: string;
}

export const { Context: ScrollAreaContext, use: useScrollAreaContextBase } =
  createRequiredContext<ScrollAreaContextValue>("ScrollArea");

export const useScrollAreaContext = (component = "ScrollArea") =>
  useScrollAreaContextBase(component);

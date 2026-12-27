import { createEffect, createSignal } from "solid-js";
import { useOutsidePress, usePresence } from "~/hooks";
import {
  createPositioner,
  flip,
  getTransformOrigin,
  hide,
  offset,
  shift,
  size,
  type Middleware,
} from "~/lib";
import { toPlacement } from "./ComboboxContent.utils";
import { useComboboxContext } from "../Combobox/Combobox.context";
import type { ComboboxContentProps } from "./ComboboxContent.types";

/** 把 reference 宽度写入 middlewareData.matchWidth，供内容层做 width 对齐 */
function matchReferenceWidth(): Middleware {
  return {
    name: "matchWidth",
    fn: (state) => ({ data: { width: state.rects.reference.width } }),
  };
}

export const useComboboxContent = (
  local: () => Required<
    Pick<ComboboxContentProps, "side" | "align" | "alignOffset" | "sideOffset">
  >,
) => {
  const ctx = useComboboxContext("ComboboxContent");

  const pos = createPositioner(ctx.reference, ctx.floating, {
    placement: () => toPlacement(local().side, local().align),
    strategy: "fixed",
    middleware: () => [
      offset({
        mainAxis: local().sideOffset,
        crossAxis: local().alignOffset,
      }),
      flip(),
      shift({ padding: 8 }),
      size({ padding: 8 }),
      matchReferenceWidth(),
      hide(),
    ],
  });

  createEffect(
    () => ctx.open(),
    (open) => {
      if (open) pos.update();
    },
  );

  const [contentElement, setContentElement] = createSignal<HTMLElement>();
  const mounted = usePresence({
    visible: () => ctx.open(),
    element: contentElement,
  });

  useOutsidePress({
    enabled: () => ctx.open(),
    isOutside: (event) => {
      const target = event.target as Node;
      return (
        !ctx.reference()?.contains(target) && !ctx.floating()?.contains(target)
      );
    },
    onOutside: (event) => ctx.close("outside-press", event),
  });

  const style = () => {
    const width = pos.matchWidth();
    return {
      ...pos.floatingStyles(),
      "z-index": 1000,
      opacity: pos.isPositioned() ? 1 : 0,
      width: width ? `${width}px` : undefined,
      // 内层样式用这两个变量控制宽度与缩放原点；之前只声明了类名没赋值。
      "--anchor-width": width ? `${width}px` : undefined,
      "--transform-origin": getTransformOrigin(pos.placement()),
    };
  };

  return {
    ctx,
    style,
    placement: pos.placement,
    mounted,
    contentElement,
    setContentElement,
  };
};

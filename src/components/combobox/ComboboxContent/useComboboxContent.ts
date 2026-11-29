import { createEffect } from "solid-js";
import {
  createPositioner,
  flip,
  getTransformOrigin,
  hide,
  offset,
  shift,
  size,
} from "~/lib";
import { toPlacement } from "./ComboboxContent.utils";
import { useComboboxContext } from "../Combobox/Combobox.context";
import type { ComboboxContentProps } from "./ComboboxContent.types";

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
      hide(),
    ],
  });

  const referenceWidth = () => ctx.reference()?.getBoundingClientRect().width;

  createEffect(
    () => ctx.open(),
    (open) => {
      if (open) pos.update();
    },
  );

  createEffect(
    () => ctx.open(),
    (open) => {
      if (!open) return;

      const onPointerDown = (e: PointerEvent) => {
        const target = e.target as Node;
        if (
          !ctx.reference()?.contains(target) &&
          !ctx.floating()?.contains(target)
        ) {
          ctx.close();
        }
      };

      document.addEventListener("pointerdown", onPointerDown, {
        capture: true,
      });
      return () =>
        document.removeEventListener("pointerdown", onPointerDown, {
          capture: true,
        });
    },
  );

  const style = () => {
    const width = referenceWidth();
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

  return { ctx, style };
};

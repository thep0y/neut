import { Show, omit } from "solid-js";
import { Portal } from "@solidjs/web";
import { cn, createRefEffect } from "~/utils";
import { getAlignment, getSide } from "~/lib";
import type { ComboboxContentProps } from "./ComboboxContent.types";
import { useComboboxContent } from "./useComboboxContent";

export function ComboboxContent(props: ComboboxContentProps) {
  // 显式 undefined 不能被 merge 当成默认值覆盖；用 accessor 归一。
  const local = () => ({
    side: props.side ?? "bottom",
    align: props.align ?? "start",
    sideOffset: props.sideOffset ?? 6,
    alignOffset: props.alignOffset ?? 0,
  });
  const others = omit(
    props,
    "side",
    "align",
    "alignOffset",
    "sideOffset",
    "class",
    "style",
    "id",
    "children",
  );

  const { ctx, style, placement, mounted, setContentElement } =
    useComboboxContent(local);

  return (
    <Show when={mounted()}>
      <Portal>
        <div
          ref={createRefEffect((el) => {
            ctx.setFloating(el);

            return () => ctx.setFloating(undefined);
          })}
          style={style()}
        >
          <div
            ref={setContentElement}
            id={ctx.contentId}
            data-slot="combobox-content"
            data-chips={ctx.multiple() ? "" : undefined}
            data-open={ctx.open() ? "" : undefined}
            data-closed={ctx.open() ? undefined : ""}
            data-side={getSide(placement())}
            data-align={getAlignment(placement()) ?? "center"}
            class={cn(
              "group/combobox-content relative max-h-[min(24rem,calc(100dvh-1rem))] w-(--anchor-width) max-w-[calc(100vw-1rem)] min-w-[calc(var(--anchor-width)+(--spacing(7)))] origin-(--transform-origin) overflow-hidden rounded-md bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[chips=true]:min-w-(--anchor-width) data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 *:data-[slot=input-group]:m-1 *:data-[slot=input-group]:mb-0 *:data-[slot=input-group]:h-8 *:data-[slot=input-group]:border-input/30 *:data-[slot=input-group]:bg-input/30 *:data-[slot=input-group]:shadow-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
              props.class,
            )}
            style={{
              position: "relative",
              width: "var(--anchor-width)",
              "max-height": "min(24rem, calc(100dvh - 1rem))",
              overflow: "hidden",
              ...(typeof props.style === "object" ? props.style : undefined),
            }}
            {...others}
          >
            {props.children}
          </div>
        </div>
      </Portal>
    </Show>
  );
}

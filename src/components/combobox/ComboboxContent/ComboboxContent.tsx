import { Show, omit, createMemo, merge } from "solid-js";
import { Portal } from "@solidjs/web";
import { clsx, createRefEffect } from "~/utils";
import type { ComboboxContentProps } from "./ComboboxContent.types";
import { useComboboxContent } from "./useComboboxContent";

export function ComboboxContent(props: ComboboxContentProps) {
  const merged = merge(
    { side: "bottom", align: "start", sideOffset: 6, alignOffset: 0 } as const,
    props,
  );
  const others = createMemo(() => ({
    ...omit(merged, "side", "align", "alignOffset", "sideOffset"),
  }));

  const { ctx, style } = useComboboxContent(() => merged);

  return (
    <Show when={ctx.open()}>
      <Portal>
        <div
          ref={createRefEffect((el) => {
            ctx.setFloating(el);

            return () => ctx.setFloating(undefined);
          })}
          style={style()}
        >
          <div
            id={ctx.contentId}
            data-slot="combobox-content"
            data-chips={ctx.multiple() ? "" : undefined}
            data-side={merged.side}
            data-align={merged.align}
            class={clsx(
              "group/combobox-content relative max-h-[min(24rem,calc(100dvh-1rem))] w-(--anchor-width) max-w-[calc(100vw-1rem)] min-w-[calc(var(--anchor-width)+(--spacing(7)))] origin-(--transform-origin) overflow-hidden rounded-md bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[chips=true]:min-w-(--anchor-width) data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 *:data-[slot=input-group]:m-1 *:data-[slot=input-group]:mb-0 *:data-[slot=input-group]:h-8 *:data-[slot=input-group]:border-input/30 *:data-[slot=input-group]:bg-input/30 *:data-[slot=input-group]:shadow-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
              merged.class,
            )}
            {...others()}
          />
        </div>
      </Portal>
    </Show>
  );
}

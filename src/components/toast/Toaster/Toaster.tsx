import { For, Show, type Component, merge } from "solid-js";
import { Portal } from "@solidjs/web";
import { removeToast, useSonner } from "../state/toast";
import type { ToasterProps } from "./Toaster.types";
import { clsx } from "~/utils";
import { getDocumentDirection } from "./Toaster.utils";
import { ToastViewport } from "./ToastViewport";
import { useToaster } from "./useToaster";

/**
 * toast 容器：负责"有哪些视口、每个视口放哪些 toast"，具体渲染交给
 * `ToastViewport`，选择/展开算法交给 `useToaster`。
 */
export const Toaster: Component<ToasterProps> = (props) => {
  const merged = merge(
    {
      position: "bottom-right",
      gap: 14,
      visibleToasts: 3,
      dir: getDocumentDirection(),
      containerAriaLabel: "Notifications",
      hotkey: ["altKey", "KeyT"] as string[],
    } as const,
    props,
  );

  const sonner = useSonner();

  const { expanded, setExpanded, possiblePositions, visibleToastsForPosition } =
    useToaster({
      toasts: () => sonner.toasts,
      toasterId: () => merged.id,
      position: () => merged.position,
      visibleToasts: () => merged.visibleToasts,
      expand: () => merged.expand,
      hotkey: () => merged.hotkey,
    });

  return (
    <Portal>
      <div
        data-slot="toaster"
        data-invert={merged.invert ? "" : undefined}
        dir={merged.dir === "auto" ? getDocumentDirection() : merged.dir}
        class={clsx(merged.class)}
      >
        <For each={possiblePositions()}>
          {(position) => (
            <Show when={visibleToastsForPosition(position).length > 0}>
              <ToastViewport
                position={position}
                toasts={visibleToastsForPosition(position)}
                expanded={expanded()}
                gap={merged.gap}
                ariaLabel={merged.customAriaLabel ?? merged.containerAriaLabel}
                offset={merged.offset}
                mobileOffset={merged.mobileOffset}
                style={merged.style}
                closeButton={merged.closeButton}
                duration={merged.duration}
                icons={merged.icons}
                variant={merged.variant}
                richColors={merged.richColors}
                invert={merged.invert}
                swipeDirections={merged.swipeDirections}
                toastOptions={merged.toastOptions}
                onExpandChange={setExpanded}
                onRemove={removeToast}
              />
            </Show>
          )}
        </For>
      </div>
    </Portal>
  );
};

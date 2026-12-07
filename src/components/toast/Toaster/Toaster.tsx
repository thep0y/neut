import {
  For,
  Show,
  type Component,
  createSignal,
  merge,
  onSettled,
} from "solid-js";
import { Portal } from "@solidjs/web";
import { removeToast, useSonner } from "../state/toast";
import type { ToasterProps } from "./Toaster.types";
import { cn } from "~/utils";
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
      containerAriaLabel: "Notifications",
      hotkey: ["altKey", "KeyT"] as string[],
    } as const,
    props,
  );

  // 服务端没有 document，首帧固定 ltr；客户端挂载后再读真实方向。
  // 这样 SSR 输出与 hydration 首帧一致，避免 dir 属性 mismatch。
  const [documentDir, setDocumentDir] = createSignal<"ltr" | "rtl">("ltr");
  onSettled(() => {
    const dir = getDocumentDirection();
    setDocumentDir(dir === "rtl" ? "rtl" : "ltr");
  });

  const resolvedDir = () => {
    const explicit = merged.dir;
    if (explicit && explicit !== "auto") return explicit;
    return documentDir();
  };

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
        dir={resolvedDir()}
        class={cn(merged.class)}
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

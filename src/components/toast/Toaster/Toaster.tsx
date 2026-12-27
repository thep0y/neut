import { For, type Component, createSignal, merge, onSettled } from "solid-js";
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

  // Solid 2 的 merge 允许显式 undefined 覆盖默认值；公共组件需要在这里
  // 兜底，避免包装组件透传可选 prop 时把 undefined 送进滚动/热键逻辑。
  const position = () => merged.position ?? "bottom-right";
  const hotkey = () => merged.hotkey ?? ["altKey", "KeyT"];
  const visibleToasts = () => merged.visibleToasts ?? 3;
  const gap = () => merged.gap ?? 14;
  const ariaLabel = () =>
    merged.customAriaLabel ?? merged.containerAriaLabel ?? "Notifications";

  const sonner = props.store?.useSonner() ?? useSonner();
  const removeToastFromStore = props.store?.removeToast ?? removeToast;

  const { expanded, setExpanded, possiblePositions, visibleToastsForPosition } =
    useToaster({
      toasts: () => sonner.toasts,
      toasterId: () => merged.id,
      position,
      visibleToasts,
      expand: () => merged.expand,
      hotkey,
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
            // 视口始终挂载：live region 必须早于第一条 toast 存在于 DOM，
            // 否则读屏会把"容器 + 内容同帧出现"当成没有新增。空视口没有内容，
            // 不产生可见布局。
            <ToastViewport
              position={position}
              toasts={visibleToastsForPosition(position)}
              expanded={expanded()}
              gap={gap()}
              ariaLabel={ariaLabel()}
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
              onRemove={removeToastFromStore}
            />
          )}
        </For>
      </div>
    </Portal>
  );
};

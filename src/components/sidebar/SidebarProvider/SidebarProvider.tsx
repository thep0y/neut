import {
  createMemo,
  createSignal,
  onSettled,
  untrack,
  omit,
  merge,
} from "solid-js";
import type { SidebarProviderProps } from "./SidebarProvider.types";
import {
  SIDEBAR_COOKIE_MAX_AGE,
  SIDEBAR_COOKIE_NAME,
  SIDEBAR_KEYBOARD_SHORTCUT,
  SIDEBAR_WIDTH,
  SIDEBAR_WIDTH_ICON,
} from "./SidebarProvider.consts";
import { SidebarContext } from "./SidebarProvider.context";
import { clsx } from "~/utils";
import { useIsMobile } from "./useIsMobile";

export const SidebarProvider = (props: SidebarProviderProps) => {
  const merged = merge({ defaultOpen: true } as const, props);
  const others = createMemo(() => ({
    ...omit(
      merged,
      "open",
      "onOpenChange",
      "defaultOpen",
      "class",
      "style",
      "children",
    ),
  }));

  const isMobile = useIsMobile();

  const [openMobile, setOpenMobile] = createSignal(false);

  // 内部状态；是否受控只看 merged.open 是否存在（见 setOpen）。
  // defaultOpen 只是初始值：用 untrack 明确这是"只读一次"的快照，
  // 后续 props.defaultOpen 变化不应重置用户已经切换过的状态。
  const [_open, _setOpen] = createSignal(untrack(() => merged.defaultOpen));
  const open = createMemo(() => merged.open ?? _open());

  const setOpen = (value: boolean | ((value: boolean) => boolean)) => {
    const openState = typeof value === "function" ? value(open()) : value;
    // 受控判定只看 open，不看回调是否存在；否则 defaultOpen + onOpenChange
    // 这种最常见的“通知但不接管”用法会永远打不开。
    if (merged.open === undefined) _setOpen(openState);
    merged.onOpenChange?.(openState);

    // biome-ignore lint/suspicious/noDocumentCookie: This sets the cookie to keep the sidebar state.
    document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
  };

  // Helper to toggle the sidebar.
  const toggleSidebar = () =>
    isMobile() ? setOpenMobile((open) => !open) : setOpen((open) => !open);

  // 全局快捷键是一次性组件级 setup：放在 onSettled 里注册并返回解绑函数。
  onSettled(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === SIDEBAR_KEYBOARD_SHORTCUT &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        toggleSidebar();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  // We add a state so that we can do data-state="expanded" or "collapsed".
  // This makes it easier to style the sidebar with Tailwind classes.
  const state = createMemo(() => (open() ? "expanded" : "collapsed"));

  return (
    <SidebarContext
      value={{
        state,
        open,
        setOpen,
        isMobile,
        openMobile,
        setOpenMobile,
        toggleSidebar,
      }}
    >
      <div
        data-slot="sidebar-wrapper"
        style={{
          "--sidebar-width": SIDEBAR_WIDTH,
          "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
          ...merged.style,
        }}
        class={clsx(
          "group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-neutral-50 dark:has-data-[variant=inset]:bg-neutral-900",
          merged.class,
        )}
        {...others()}
      >
        {merged.children}
      </div>
    </SidebarContext>
  );
};

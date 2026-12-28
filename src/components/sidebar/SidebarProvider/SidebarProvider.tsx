import {
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  omit,
  merge,
  untrack,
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
import { cn } from "~/utils";
import { useIsMobile } from "./useIsMobile";

export const SidebarProvider = (props: SidebarProviderProps) => {
  const merged = merge({ defaultOpen: true } as const, props);
  const others = omit(
    merged,
    "open",
    "onOpenChange",
    "defaultOpen",
    "class",
    "style",
    "children",
  );

  const isMobile = useIsMobile();

  const [openMobile, setOpenMobile] = createSignal(false);

  // 离开移动端断点时收起移动 Sheet，避免回到移动端后无操作自动弹出。
  createEffect(
    () => isMobile(),
    (mobile) => {
      if (!mobile) setOpenMobile(false);
    },
  );

  // 内部状态；是否受控只看 merged.open 是否存在（见 setOpen）。
  // defaultOpen 只读一次作为初始值：untrack 声明一次性快照，
  // 父级后续改 default 不覆盖本地开关状态（setter 覆盖成本地开关状态）。
  const [_open, _setOpen] = createSignal(
    untrack(() => props.defaultOpen ?? true),
  );
  const open = createMemo(() => merged.open ?? _open());

  const setOpen = (value: boolean | ((value: boolean) => boolean)) => {
    const openState = typeof value === "function" ? value(open()) : value;
    // 受控判定只看 open，不看回调是否存在；否则 defaultOpen + onOpenChange
    // 这种最常见的“通知但不接管”用法会永远打不开。
    if (merged.open === undefined) {
      _setOpen(openState);
      // cookie 是"非受控状态已经落地"的副作用；受控父级可能拒绝变化，
      // 这时不能把用户想要的值写进 cookie。SSR 下没有 document。
      if (typeof document !== "undefined") {
        const secure =
          typeof location !== "undefined" && location.protocol === "https:"
            ? "; Secure"
            : "";
        // biome-ignore lint/suspicious/noDocumentCookie: This sets the cookie to keep the sidebar state.
        document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
      }
    }
    merged.onOpenChange?.(openState);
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
        class={cn(
          "group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar",
          merged.class,
        )}
        {...others}
      >
        {merged.children}
      </div>
    </SidebarContext>
  );
};

import { cn } from "~/utils";

// 滑块底色跟随主题 token：浅色用 background（默认即白），深色用 foreground（≈白）保持与轨道的对比度。
export const classes = cn(
  "absolute block size-3 shrink-0 rounded-full border border-ring bg-background dark:bg-foreground ring-ring/50 transition-[color,box-shadow] select-none after:absolute after:-inset-2 hover:ring-3 focus-visible:ring-3 focus-visible:outline-hidden active:ring-3 data-disabled:pointer-events-none",
  "data-[orientation=horizontal]:-translate-1/2 data-[orientation=horizontal]:top-1/2 data-[orientation=horizontal]:inset-s-(--position)",
  "data-[orientation=vertical]:-translate-x-1/2 data-[orientation=vertical]:translate-y-1/2 data-[orientation=vertical]:left-1/2 data-[orientation=vertical]:bottom-(--position)",
);

import { createSignal, omit, createMemo, merge } from "solid-js";
import { clsx } from "~/utils";
import type { AvatarProps } from "./Avatar.types";
import { AvatarContext } from "./Avatar.context";

export const Avatar = (props: AvatarProps) => {
  const merged = merge({ size: "md" } as const, props);

  const others = createMemo(() => ({
    ...omit(merged, "size", "class", "children"),
  }));

  // 只有提供可访问名称时才需要 role=img（否则 aria-label 在普通 span 上非法）；
  // 用户显式传 role 时以其为准。
  const hasAccessibleName = () =>
    merged["aria-label"] !== undefined ||
    merged["aria-labelledby"] !== undefined;
  const role = () => merged.role ?? (hasAccessibleName() ? "img" : undefined);

  const [imageLoadFailed, setImageLoadFailed] = createSignal(false);
  const [imagePresent, setImagePresent] = createSignal(false);

  return (
    <span
      data-slot="avatar"
      data-size={merged.size}
      role={role()}
      class={[
        clsx(
          "group/avatar relative flex size-8 shrink-0 overflow-hidden rounded-full select-none after:absolute after:inset-0 after:rounded-full after:border after:border-neutral-200 dark:after:border-white/10 after:mix-blend-darken data-[size=lg]:size-10 data-[size=sm]:size-6 dark:after:mix-blend-lighten",
          merged.class,
        ),
      ]}
      {...others()}
    >
      <AvatarContext
        value={{
          imageLoadFailed,
          setImageLoadFailed,
          imagePresent,
          setImagePresent,
        }}
      >
        {merged.children}
      </AvatarContext>
    </span>
  );
};

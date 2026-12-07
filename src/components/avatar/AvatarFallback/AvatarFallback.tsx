import { Show, omit } from "solid-js";
import { cn } from "~/utils";
import type { AvatarFallbackProps } from "./AvatarFallback.types";
import { useAvatarContext } from "../Avatar/Avatar.context";

export const AvatarFallback = (props: AvatarFallbackProps) => {
  const { imageLoadFailed, imagePresent } = useAvatarContext();

  const others = omit(props, "class", "children");

  return (
    <Show when={!imagePresent() || imageLoadFailed()}>
      <span
        data-slot="avatar-fallback"
        class={[
          cn(
            "flex size-full items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 text-sm text-neutral-500 dark:text-neutral-400 group-data-[size=sm]/avatar:text-xs",
            props.class,
          ),
        ]}
        {...others}
      >
        {props.children}
      </span>
    </Show>
  );
};

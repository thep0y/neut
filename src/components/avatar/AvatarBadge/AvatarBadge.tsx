import { omit } from "solid-js";
import { cn } from "~/utils";
import type { AvatarBadgeProps } from "./AvatarBadge.types";

export const AvatarBadge = (props: AvatarBadgeProps) => {
  const others = omit(props, "class", "children");

  return (
    <span
      data-slot="avatar-badge"
      class={[
        cn(
          "absolute right-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full",
          "bg-primary text-primary-foreground bg-blend-color ring-2 ring-background select-none",
          "group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden",
          "group-data-[size=md]/avatar:size-2.5 group-data-[size=md]/avatar:[&>svg]:size-2",
          "group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </span>
  );
};

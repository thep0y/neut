import { omit } from "solid-js";
import { cn } from "~/utils";
import type { AvatarGroupProps } from "./AvatarGroup.types";

export const AvatarGroup = (props: AvatarGroupProps) => {
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="avatar-group"
      class={[
        cn(
          "group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-white dark:*:data-[slot=avatar]:ring-neutral-950",
          props.class,
        ),
      ]}
      {...others}
    >
      {props.children}
    </div>
  );
};

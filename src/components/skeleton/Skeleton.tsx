import { omit } from "solid-js";
import type { SkeletonProps } from "./Skeleton.types";
import { cn } from "~/utils";

export const Skeleton = (props: SkeletonProps) => {
  const others = omit(props, "class");

  return (
    <div
      data-slot="skeleton"
      class={[cn("animate-pulse rounded-md bg-muted", props.class)]}
      {...others}
    />
  );
};

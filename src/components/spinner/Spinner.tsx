import { LoaderCircle, type LucideProps } from "@lucide/solid";
import { omit } from "solid-js";
import { clsx } from "~/utils";
import { classes } from "./Spinner.styles";
import type { SpinnerProps } from "./Spinner.types";

export const Spinner = (props: SpinnerProps) => {
  // 组件对外暴露完整的 svg 属性（允许 width={false} 这类 RemoveAttribute），
  // 而 LucideProps 只声明了可用的 svg 属性子集；这里收窄到图标的 props，
  // 避免用 any 丢掉整张 props 的类型检查。
  const others = omit(props, "class") as unknown as LucideProps;

  return (
    <LoaderCircle
      data-slot="spinner"
      class={clsx(classes, props.class)}
      role="status"
      aria-label="Loading"
      {...others}
    />
  );
};

import { omit } from "solid-js";
import { cn } from "~/utils";
import classes from "./ButtonGroupText.styles";
import type { ButtonGroupTextProps } from "./ButtonGroupText.types";

export const ButtonGroupText = (props: ButtonGroupTextProps) => {
  // class 必须摘出来：`class=` 写在 `{...props}` 之前时，
  // Solid 的 spread 会用 class 重设类名，把内置样式整体覆盖掉
  const others = omit(props, "class", "children");

  return (
    <div
      data-slot="button-group-text"
      class={[cn(classes, props.class)]}
      {...others}
    >
      {props.children}
    </div>
  );
};

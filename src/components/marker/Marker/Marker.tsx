import { omit } from "solid-js";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { cn } from "~/utils";
import { markerVariants } from "./Marker.styles";
import type { MarkerProps } from "./Marker.types";

/**
 * 会话中的行内标记：状态、系统提示、带下边框的行、或带标签的分隔条。
 * 多态渲染（默认 div，可换 button/a）；展示型可加 `role="status"`。
 */
export const Marker = <T extends ValidComponent = "div">(
  props: MarkerProps<T>,
) => {
  const variant = () => props.variant ?? "default";
  const rest = omit(props, "variant", "component", "class");
  const Component = dynamic(
    () => (props.component as ValidComponent | undefined) ?? "div",
  );

  return (
    <Component
      {...rest}
      data-slot="marker"
      data-variant={variant()}
      class={[cn(markerVariants({ variant: variant() }), props.class)]}
    />
  );
};

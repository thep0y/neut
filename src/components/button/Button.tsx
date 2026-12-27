import { children, createMemo, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { cn, logger } from "~/utils";
import s from "./Button.styles";
import type { ButtonProps, ButtonValidElement } from "./Button.types";

const log = logger.child("Button");

export const Button = <T extends ButtonValidElement = "button">(
  props: ButtonProps<T>,
) => {
  const variant = () => props.variant ?? "primary";
  const size = () => props.size ?? "md";
  const component = () => props.component ?? "button";

  const others = omit(
    props,
    "component",
    "variant",
    "size",
    "icon",
    "iconPosition",
    "class",
    "children",
    "onClick",
  );

  const Component = dynamic(() => component() as ValidComponent);
  const iconOnly = createMemo(() => !!props.icon && !props.children);

  const iconWithAttr = (
    icon: JSX.Element,
    position: "inline-start" | "inline-end",
  ) => <span data-icon={position}>{icon}</span>;

  const resolved = children(() => {
    if (
      import.meta.env.DEV &&
      iconOnly() &&
      !(props as Record<string, unknown>)["aria-label"]
    ) {
      log.warn("icon-only button must have an aria-label");
    }

    return props.icon ? (
      iconOnly() ? (
        props.icon
      ) : (
        <>
          {(!props.iconPosition || props.iconPosition === "left") &&
            iconWithAttr(props.icon, "inline-start")}
          {props.children}
          {props.iconPosition === "right" &&
            iconWithAttr(props.icon, "inline-end")}
        </>
      )
    ) : (
      props.children
    );
  });

  return (
    <Component
      data-slot="button"
      data-size={size()}
      onClick={props.onClick}
      class={[
        cn(
          s({
            variant: variant(),
            size: iconOnly() ? undefined : size(),
            iconSize: iconOnly() ? size() : undefined,
          }),
          props.class,
        ),
      ]}
      {...others}
      type={component() === "button" ? (props.type ?? "button") : props.type}
    >
      {resolved()}
    </Component>
  );
};

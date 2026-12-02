import { children, createMemo, createUniqueId, omit, merge } from "solid-js";
import type { JSX } from "@solidjs/web";
import { dynamic, type ValidComponent } from "@solidjs/web";
import { clsx, logger } from "~/utils";
import s from "./Button.styles";
import type { ButtonProps, ButtonValidElement } from "./Button.types";

const log = logger.child("Button");

export const Button = <T extends ButtonValidElement = "button">(
  props: ButtonProps<T>,
) => {
  const merged = merge(
    {
      variant: "primary",
      size: "md",
      component: "button",
      id: createUniqueId(),
    } as const,
    props,
  );

  const others = omit(
    merged,
    "component",
    "variant",
    "size",
    "icon",
    "iconPosition",
    "class",
    "children",
    "onClick",
  );

  const Component = dynamic(() => merged.component as ValidComponent);
  const iconOnly = createMemo(() => !!merged.icon && !merged.children);

  const iconWithAttr = (
    icon: JSX.Element,
    position: "inline-start" | "inline-end",
  ) => <span data-icon={position}>{icon}</span>;

  const resolved = children(() => {
    if (import.meta.env.DEV && iconOnly() && !others["aria-label"]) {
      log.warn("icon-only button must have an aria-label");
    }

    return merged.icon ? (
      iconOnly() ? (
        <>
          {merged.icon}
          <span class="sr-only">{others["aria-label"]}</span>
        </>
      ) : (
        <>
          {(!merged.iconPosition || merged.iconPosition === "left") &&
            iconWithAttr(merged.icon, "inline-start")}
          {merged.children}
          {merged.iconPosition === "right" &&
            iconWithAttr(merged.icon, "inline-end")}
        </>
      )
    ) : (
      merged.children
    );
  });

  return (
    <Component
      data-slot="button"
      data-size={merged.size}
      type={
        merged.component === "button" ? (others.type ?? "button") : undefined
      }
      onClick={merged.onClick}
      class={[
        clsx(
          s({
            variant: merged.variant,
            size: iconOnly() ? undefined : merged.size,
            iconSize: iconOnly() ? merged.size : undefined,
          }),
          merged.class,
        ),
      ]}
      {...others}
    >
      {resolved()}
    </Component>
  );
};

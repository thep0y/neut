import type { BaseProps, PolymorphicProps, ResolvedProps } from "~/types";
import type { JSX, type ValidComponent, type ComponentProps } from "@solidjs/web";

type IsACompatible<T extends ValidComponent> = T extends "a"
  ? true
  : ComponentProps<T> extends Pick<
        JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
        "href"
      >
    ? true
    : false;

export type BreadcrumbLinkProps<
  T extends ValidComponent = "a",
  _Check = IsACompatible<T> extends true
    ? true
    : ["Error: T must be 'a' or a-compatible component", T],
> = PolymorphicProps<T, BaseProps>;

export type ResolvedBreadcrumbLinkProps = ResolvedProps<
  BreadcrumbLinkProps<"a">,
  "a"
>;

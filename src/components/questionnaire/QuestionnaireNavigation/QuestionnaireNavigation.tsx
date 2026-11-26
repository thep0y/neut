import { merge, omit } from "solid-js";
import { Button } from "~/components/button";
import { clsx } from "~/utils";
import type { MouseEventHandler } from "~/types";
import { useQuestionnaireRootContext } from "../questionnaire.context";
import type { QuestionnaireNavigationProps } from "../questionnaire.types";

type NavigationKind = "previous" | "skip" | "next" | "submit";

interface NavButtonProps extends QuestionnaireNavigationProps {
  kind: NavigationKind;
}

function defaultLabel(kind: NavigationKind) {
  switch (kind) {
    case "previous":
      return "Previous";
    case "skip":
      return "Skip";
    case "next":
      return "Next";
    case "submit":
      return "Submit";
  }
}

function NavButton(props: NavButtonProps) {
  const root = useQuestionnaireRootContext("QuestionnaireNavigation");
  const merged = merge(
    {
      variant: undefined,
      size: "md" as const,
      disabled: false,
    },
    props,
  );
  const rest = omit(merged, "kind", "class", "variant", "size", "disabled", "onClick", "children", "type");

  const visible = () => {
    const state = root.state();
    switch (merged.kind) {
      case "previous":
        return state.total > 1 && !state.first;
      case "next":
        return state.total > 1 && !state.last;
      case "skip":
        return root.activeItemRequired() === false;
      case "submit":
        return state.total > 0 && state.last;
    }
  };

  const shortcut = () =>
    visible() &&
    !merged.disabled &&
    (merged.kind === "next" || merged.kind === "submit")
      ? "Enter"
      : null;

  const handleClick: MouseEventHandler<"button"> = (event) => {
    const userOnClick = merged.onClick as
      | ((e: typeof event) => void)
      | [(data: unknown, e: typeof event) => void, unknown]
      | undefined;
    if (Array.isArray(userOnClick)) userOnClick[0](userOnClick[1], event);
    else userOnClick?.(event);
    if (event?.defaultPrevented) return;
    if (merged.kind === "previous") root.goPrevious();
    else if (merged.kind === "skip") root.skipCurrent();
    else if (merged.kind === "next") root.goNext();
  };

  return (
    <Button
      {...rest}
      type={merged.type ?? (merged.kind === "submit" ? "submit" : "button")}
      variant={
        merged.variant ??
        (merged.kind === "previous" || merged.kind === "skip"
          ? "outline"
          : "primary")
      }
      size={merged.size}
      disabled={merged.disabled}
      onClick={handleClick}
      data-slot={`questionnaire-${merged.kind}`}
      data-visible={visible() ? "" : undefined}
      data-hidden={visible() ? undefined : ""}
      data-status={root.activeItemStatus() ?? undefined}
      data-shortcut={shortcut() ?? undefined}
      data-disabled={merged.disabled ? "" : undefined}
      aria-hidden={(!visible() ? true : undefined === undefined ? undefined : typeof !visible() ? true : undefined === "boolean" ? (!visible() ? true : undefined ? "true" : "false") : !visible() ? true : undefined)}
      aria-keyshortcuts={shortcut() ?? undefined}
      hidden={!visible()}
      inert={!visible()}
      tabindex={visible() ? 0 : -1}
      class={[clsx(
        merged.kind === "previous" && "justify-self-start",
        merged.kind !== "previous" && "justify-self-end",
        merged.class,
      )]}
    >
      {merged.children ?? defaultLabel(merged.kind)}
    </Button>
  );
}

export const QuestionnairePrevious = (props: QuestionnaireNavigationProps) => (
  <NavButton {...props} kind="previous" />
);
export const QuestionnaireSkip = (props: QuestionnaireNavigationProps) => (
  <NavButton {...props} kind="skip" />
);
export const QuestionnaireNext = (props: QuestionnaireNavigationProps) => (
  <NavButton {...props} kind="next" />
);
export const QuestionnaireSubmit = (props: QuestionnaireNavigationProps) => (
  <NavButton {...props} kind="submit" />
);

import {
  children,
  createEffect,
  createMemo,
  merge,
  omit,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { cn, createRefEffect } from "~/utils";
import { QuestionnaireItemContext } from "../questionnaire.context";
import { useQuestionnaireItem } from "../useQuestionnaireItem";
import type {
  QuestionnaireItemProps,
  QuestionnaireItemStatus,
} from "../questionnaire.types";

interface ItemFieldsetProps {
  merged: QuestionnaireItemProps;
  rest: Record<string, unknown>;
  engine: ReturnType<typeof useQuestionnaireItem>;
  children: JSX.Element;
}

/** Provider 内部的 fieldset shell：在 Item owner 下解析 children 一次。 */
function QuestionnaireItemFieldset(props: ItemFieldsetProps) {
  const resolved = children(() => props.children);
  const content = createMemo(() => resolved());
  const describedBy = createMemo(() => {
    // 先解析 children，让 Description/Error 在 SSR 渲染期登记的 id 可见。
    content();
    return props.engine.describedBy();
  });
  return (
    <fieldset
      {...props.rest}
      ref={createRefEffect((el) => {
        const unregister = props.engine.registerElement(el);
        return () => unregister?.();
      })}
      disabled={props.engine.context.disabled()}
      hidden={!props.engine.context.active()}
      inert={!props.engine.context.active()}
      tabindex={-1}
      aria-describedby={describedBy()}
      aria-invalid={props.engine.context.invalid() ? "true" : undefined}
      aria-keyshortcuts={props.engine.keyshortcuts()}
      data-slot="questionnaire-item"
      data-active={props.engine.context.active() ? "" : undefined}
      data-status={props.engine.context.status()}
      data-invalid={props.engine.context.invalid() ? "" : undefined}
      data-disabled={props.engine.context.disabled() ? "" : undefined}
      class={[
        cn(
          "flex min-w-0 flex-col gap-4 border-0 p-0 outline-none",
          props.merged.class,
        ),
      ]}
    >
      {content()}
    </fieldset>
  );
}

/** 单个题目:fieldset,非激活时 hidden + inert,并向 Root 注册命令式句柄 */
export function QuestionnaireItem(props: QuestionnaireItemProps) {
  const merged = merge(
    { required: false, multiple: false, disabled: false, invalid: false },
    props,
  );
  const rest = omit(
    merged,
    "name",
    "required",
    "multiple",
    "disabled",
    "invalid",
    "onStatusChange",
    "describedBy",
    "class",
    "children",
  );
  const engine = useQuestionnaireItem({
    // name 只作为初始注册读一次；其余字段传 accessor，由使用方在跟踪域内读取。
    name: untrack(() => merged.name),
    required: () => merged.required,
    multiple: () => merged.multiple,
    disabled: () => merged.disabled,
    invalid: () => merged.invalid,
    describedBy: () => merged.describedBy,
  });

  let lastStatus: QuestionnaireItemStatus | undefined;
  createEffect(
    () => ({
      status: engine.context.status(),
      // 在 compute 阶段读取，避免在 effect 回调里直接读 merge 视图。
      onStatusChange: merged.onStatusChange,
    }),
    ({ status, onStatusChange }) => {
      if (lastStatus !== undefined && lastStatus !== status) {
        onStatusChange?.(status);
      }
      lastStatus = status;
    },
  );

  return (
    <QuestionnaireItemContext value={engine.context}>
      <QuestionnaireItemFieldset merged={merged} rest={rest} engine={engine}>
        {merged.children}
      </QuestionnaireItemFieldset>
    </QuestionnaireItemContext>
  );
}

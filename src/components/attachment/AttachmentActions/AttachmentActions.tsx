import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { attachmentActionsClasses } from "./AttachmentActions.styles";
import type { AttachmentActionsProps } from "./AttachmentActions.types";

/** 操作区容器，对齐到附件末端 */
export const AttachmentActions = (props: AttachmentActionsProps) => {
  const rest = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      {...rest()}
      data-slot="attachment-actions"
      class={[clsx(attachmentActionsClasses, props.class)]}
    />
  );
};

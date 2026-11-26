import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import { attachmentGroupClasses } from "./AttachmentGroup.styles";
import type { AttachmentGroupProps } from "./AttachmentGroup.types";

/** 横向可滚动、吸附对齐的附件行，两端带渐隐 */
export const AttachmentGroup = (props: AttachmentGroupProps) => {
  const rest = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      {...rest()}
      data-slot="attachment-group"
      class={[clsx(attachmentGroupClasses, props.class)]}
    />
  );
};

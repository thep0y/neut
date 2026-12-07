import { omit } from "solid-js";
import { cn } from "~/utils";
import { attachmentGroupClasses } from "./AttachmentGroup.styles";
import type { AttachmentGroupProps } from "./AttachmentGroup.types";

/** 横向可滚动、吸附对齐的附件行，两端带渐隐 */
export const AttachmentGroup = (props: AttachmentGroupProps) => {
  const rest = omit(props, "class", "children");

  return (
    <div
      {...rest}
      data-slot="attachment-group"
      class={[cn(attachmentGroupClasses, props.class)]}
    >
      {props.children}
    </div>
  );
};

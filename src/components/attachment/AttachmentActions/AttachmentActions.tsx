import { omit } from "solid-js";
import { cn } from "~/utils";
import { attachmentActionsClasses } from "./AttachmentActions.styles";
import type { AttachmentActionsProps } from "./AttachmentActions.types";

/** 操作区容器，对齐到附件末端 */
export const AttachmentActions = (props: AttachmentActionsProps) => {
  const rest = omit(props, "class", "children");

  return (
    <div
      {...rest}
      data-slot="attachment-actions"
      class={[cn(attachmentActionsClasses, props.class)]}
    >
      {props.children}
    </div>
  );
};

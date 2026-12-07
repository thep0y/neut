import { omit } from "solid-js";
import { cn } from "~/utils";
import { attachmentDescriptionClasses } from "./AttachmentDescription.styles";
import type { AttachmentDescriptionProps } from "./AttachmentDescription.types";

/** 次要信息：文件类型、大小、上传状态 */
export const AttachmentDescription = (props: AttachmentDescriptionProps) => {
  const rest = omit(props, "class", "children");

  return (
    <span
      {...rest}
      data-slot="attachment-description"
      class={[cn(attachmentDescriptionClasses, props.class)]}
    >
      {props.children}
    </span>
  );
};

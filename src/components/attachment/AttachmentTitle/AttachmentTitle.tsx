import { omit } from "solid-js";
import { cn } from "~/utils";
import { attachmentTitleClasses } from "./AttachmentTitle.styles";
import type { AttachmentTitleProps } from "./AttachmentTitle.types";

/** 附件名；uploading/processing 时应用 shimmer */
export const AttachmentTitle = (props: AttachmentTitleProps) => {
  const rest = omit(props, "class", "children");

  return (
    <span
      {...rest}
      data-slot="attachment-title"
      class={[cn(attachmentTitleClasses, props.class)]}
    >
      {props.children}
    </span>
  );
};

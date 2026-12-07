import { omit } from "solid-js";
import { cn } from "~/utils";
import { attachmentMediaVariants } from "./AttachmentMedia.styles";
import type { AttachmentMediaProps } from "./AttachmentMedia.types";

/** 附件媒体槽：图标或图片预览 */
export const AttachmentMedia = (props: AttachmentMediaProps) => {
  const variant = () => props.variant ?? "icon";

  const rest = omit(props, "variant", "class", "children");

  return (
    <div
      {...rest}
      data-slot="attachment-media"
      data-variant={variant()}
      class={[cn(attachmentMediaVariants({ variant: variant() }), props.class)]}
    >
      {props.children}
    </div>
  );
};

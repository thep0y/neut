import { omit } from "solid-js";
import { cn } from "~/utils";
import { attachmentVariants } from "./Attachment.styles";
import type { AttachmentProps } from "./Attachment.types";

/**
 * Attachment 根容器：媒体 + 内容 + 操作，用 data-state/size/orientation 驱动样式。
 * 移植自 shadcn Base UI 版 Attachment。
 */
export const Attachment = (props: AttachmentProps) => {
  const state = () => props.state ?? "done";
  const size = () => props.size ?? "default";
  const orientation = () => props.orientation ?? "horizontal";

  const rest = omit(props, "state", "size", "orientation", "class", "children");

  return (
    <div
      {...rest}
      data-slot="attachment"
      data-state={state()}
      data-size={size()}
      data-orientation={orientation()}
      class={[
        cn(
          attachmentVariants({
            size: size(),
            orientation: orientation(),
          }),
          props.class,
        ),
      ]}
    >
      {props.children}
    </div>
  );
};

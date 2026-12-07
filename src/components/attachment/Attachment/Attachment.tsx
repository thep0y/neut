import { omit, merge } from "solid-js";
import { cn } from "~/utils";
import { attachmentVariants } from "./Attachment.styles";
import type { AttachmentProps } from "./Attachment.types";

/**
 * Attachment 根容器：媒体 + 内容 + 操作，用 data-state/size/orientation 驱动样式。
 * 移植自 shadcn Base UI 版 Attachment。
 */
export const Attachment = (props: AttachmentProps) => {
  const merged = merge(
    {
      state: "done",
      size: "default",
      orientation: "horizontal",
    } as const,
    props,
  );

  const rest = omit(
    merged,
    "state",
    "size",
    "orientation",
    "class",
    "children",
  );

  return (
    <div
      {...rest}
      data-slot="attachment"
      data-state={merged.state}
      data-size={merged.size}
      data-orientation={merged.orientation}
      class={[
        cn(
          attachmentVariants({
            size: merged.size,
            orientation: merged.orientation,
          }),
          merged.class,
        ),
      ]}
    >
      {props.children}
    </div>
  );
};

import { omit, createMemo } from "solid-js";
import { clsx, mergeDefaults } from "~/utils";
import { attachmentVariants } from "./Attachment.styles";
import type { AttachmentProps } from "./Attachment.types";

/**
 * Attachment 根容器：媒体 + 内容 + 操作，用 data-state/size/orientation 驱动样式。
 * 移植自 shadcn Base UI 版 Attachment。
 */
export const Attachment = (props: AttachmentProps) => {
  const merged = mergeDefaults(
    {
      state: "done",
      size: "default",
      orientation: "horizontal",
    } as const,
    props,
  );

  const rest = createMemo(() => ({
    ...omit(merged, "state", "size", "orientation", "class"),
  }));

  return (
    <div
      {...rest()}
      data-slot="attachment"
      data-state={merged.state}
      data-size={merged.size}
      data-orientation={merged.orientation}
      class={[
        clsx(
          attachmentVariants({
            size: merged.size,
            orientation: merged.orientation,
          }),
          merged.class,
        ),
      ]}
    />
  );
};

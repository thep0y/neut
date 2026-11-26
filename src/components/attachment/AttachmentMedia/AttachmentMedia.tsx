import { omit, createMemo } from "solid-js";
import { clsx, mergeDefaults } from "~/utils";
import { attachmentMediaVariants } from "./AttachmentMedia.styles";
import type { AttachmentMediaProps } from "./AttachmentMedia.types";

/** 附件媒体槽：图标或图片预览 */
export const AttachmentMedia = (props: AttachmentMediaProps) => {
  const merged = mergeDefaults({ variant: "icon" } as const, props);

  const rest = createMemo(() => ({ ...omit(merged, "variant", "class") }));

  return (
    <div
      {...rest()}
      data-slot="attachment-media"
      data-variant={merged.variant}
      class={[
        clsx(
          attachmentMediaVariants({ variant: merged.variant }),
          merged.class,
        ),
      ]}
    />
  );
};

import { omit, createMemo } from "solid-js";
import { clsx } from "~/utils";
import type { AttachmentContentProps } from "./AttachmentContent.types";

/** 包裹标题与描述的容器 */
export const AttachmentContent = (props: AttachmentContentProps) => {
  const rest = createMemo(() => ({ ...omit(props, "class") }));

  return (
    <div
      {...rest()}
      data-slot="attachment-content"
      class={[
        clsx(
          "max-w-full min-w-0 flex-1 leading-tight group-data-[orientation=vertical]/attachment:px-1",
          props.class,
        ),
      ]}
    />
  );
};

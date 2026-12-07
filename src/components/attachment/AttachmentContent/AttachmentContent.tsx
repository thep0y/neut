import { omit } from "solid-js";
import { cn } from "~/utils";
import type { AttachmentContentProps } from "./AttachmentContent.types";

/** 包裹标题与描述的容器 */
export const AttachmentContent = (props: AttachmentContentProps) => {
  const rest = omit(props, "class", "children");

  return (
    <div
      {...rest}
      data-slot="attachment-content"
      class={[
        cn(
          "max-w-full min-w-0 flex-1 leading-tight group-data-[orientation=vertical]/attachment:px-1",
          props.class,
        ),
      ]}
    >
      {props.children}
    </div>
  );
};

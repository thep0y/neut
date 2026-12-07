import { omit } from "solid-js";
import { Button } from "~/components/button";
import type { AttachmentActionProps } from "./AttachmentAction.types";

/** 操作按钮：复用 Button，默认 ghost + 图标尺寸 */
export const AttachmentAction = (props: AttachmentActionProps) => {
  const others = omit(props, "variant", "size");

  return (
    <Button
      {...others}
      variant={props.variant ?? "ghost"}
      size={props.size ?? "xs"}
      data-slot="attachment-action"
    />
  );
};

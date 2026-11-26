import {} from "solid-js";
import { Button } from "~/components/button";
import type { AttachmentActionProps } from "./AttachmentAction.types";
import { mergeDefaults } from "~/utils";

/** 操作按钮：复用 Button，默认 ghost + 图标尺寸 */
export const AttachmentAction = (props: AttachmentActionProps) => {
  const merged = mergeDefaults(
    { variant: "ghost", size: "xs" } as const,
    props,
  );

  return <Button {...merged} data-slot="attachment-action" />;
};

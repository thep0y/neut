import { Show, onSettled, omit, createEffect } from "solid-js";
import { callEventHandler, cn } from "~/utils";
import type { AvatarImageProps } from "./AvatarImage.types";
import { useAvatarContext } from "../Avatar/Avatar.context";

export const AvatarImage = (props: AvatarImageProps) => {
  const { imageLoadFailed, setImageLoadFailed, setImagePresent } =
    useAvatarContext();

  // 图片存在期间登记给 Avatar：这样"没有图片"时 AvatarFallback 才知道该顶上
  onSettled(() => {
    setImagePresent(true);
    return () => setImagePresent(false);
  });

  const others = omit(props, "alt", "class", "onError");

  const handleError = () => {
    setImageLoadFailed(true);
  };

  // 同一 Avatar 内换一张好图时，必须复位失败态；否则 fallback 会永久占位。
  createEffect(
    () => props.src,
    () => {
      setImageLoadFailed(false);
    },
  );

  return (
    <Show when={!imageLoadFailed()}>
      <img
        data-slot="avatar-image"
        // 没有提供名称时按装饰图片处理，避免输出英文占位 alt。
        alt={props.alt ?? ""}
        onError={(event) => {
          handleError();
          callEventHandler(props.onError, event);
        }}
        class={[
          cn("aspect-square size-full rounded-full object-cover", props.class),
        ]}
        {...others}
      />
    </Show>
  );
};

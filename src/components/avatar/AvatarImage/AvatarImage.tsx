import { Show, onSettled, omit, createMemo, createEffect } from "solid-js";
import { clsx } from "~/utils";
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

  const others = createMemo(() => ({ ...omit(props, "alt", "class") }));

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
        alt={props.alt ?? "Avatar Image"}
        onError={handleError}
        class={[
          clsx(
            "aspect-square size-full rounded-full object-cover",
            props.class,
          ),
        ]}
        {...others()}
      />
    </Show>
  );
};

import { Image } from "~/index";
import type { Section } from "./shared";

function ImageBasic() {
  return (
    <div class="flex flex-col items-center gap-2">
      <Image
        src="https://picsum.photos/id/237/640/400"
        alt="A black puppy sitting on grass"
        width={320}
        height={200}
        unoptimized
        class="rounded-lg"
      />
      <span class="text-xs text-muted-foreground">
        width / height + unoptimized
      </span>
    </div>
  );
}

function ImageFill() {
  return (
    <div class="relative h-48 w-72 overflow-hidden rounded-lg">
      <Image
        src="https://picsum.photos/id/1025/640/400"
        alt="A pug resting on a blanket"
        fill
        sizes="288px"
        unoptimized
        style={{ "object-fit": "cover" }}
      />
    </div>
  );
}

export const imageSections: Section[] = [
  {
    id: "image-basic",
    title: "Basic",
    description: "Fixed dimensions with a direct, unoptimized source image.",
    component: ImageBasic,
  },
  {
    id: "image-fill",
    title: "Fill",
    description: "Fill a positioned container and cover it with object-fit.",
    component: ImageFill,
  },
];

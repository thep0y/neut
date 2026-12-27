import { For, createSignal } from "solid-js";
import { ScrollArrows } from "~/index";
import type { Section } from "./shared";

const ITEMS = Array.from({ length: 16 }, (_, index) => index + 1);

function ScrollArrowsBasic(props: { hoverScroll?: boolean; label: string }) {
  const [target, setTarget] = createSignal<HTMLElement>();

  return (
    <div class="relative w-64 rounded-lg border bg-background">
      <div
        ref={setTarget}
        role="region"
        aria-label={props.label}
        tabindex="0"
        class="max-h-48 space-y-1 overflow-y-auto rounded-lg p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <For each={ITEMS}>
          {(item) => (
            <div class="rounded px-2 py-1.5 text-sm odd:bg-muted/50">
              Item {item}
            </div>
          )}
        </For>
      </div>
      <ScrollArrows
        target={target}
        hoverScroll={props.hoverScroll}
        upClass="rounded-t-lg"
        downClass="rounded-b-lg"
      />
    </div>
  );
}

function ScrollArrowsWithHover() {
  return <ScrollArrowsBasic hoverScroll label="Scroll arrows with hover scrolling" />;
}

function ScrollArrowsWithoutHover() {
  return (
    <ScrollArrowsBasic
      hoverScroll={false}
      label="Decorative scroll arrows"
    />
  );
}

export const scrollArrowsSections: Section[] = [
  {
    id: "scroll-arrows-basic",
    title: "Hover scroll",
    description:
      "Scroll arrows appear at the edges and keep scrolling while the pointer rests in the edge band.",
    component: ScrollArrowsWithHover,
  },
  {
    id: "scroll-arrows-decorative",
    title: "Decorative only",
    description: "Disable hover scrolling when only visual hints are wanted.",
    component: ScrollArrowsWithoutHover,
  },
];

import { render } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { SliderContext } from "~/components/slider/Slider/Slider.context";
import { SliderTrack } from "~/components/slider/SliderTrack";
import { type SliderCtx, fakeCtx } from "~tests/components/slider/test-utils";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";

function wrapper(value: SliderCtx) {
  return (props: { children: JSX.Element }) => (
    <SliderContext value={value}>{props.children}</SliderContext>
  );
}

function track(container: HTMLElement): HTMLElement {
  return container.querySelector('[data-slot="slider-track"]') as HTMLElement;
}

describe("SliderTrack", () => {
  it("写出 data-slot 与 data-orientation", () => {
    const { container } = render(() => <SliderTrack />, {
      wrapper: wrapper(fakeCtx({ orientation: () => "vertical" })),
    });

    flush();

    expect(track(container)).toHaveAttribute("data-slot", "slider-track");
    flush();
    expect(track(container)).toHaveAttribute("data-orientation", "vertical");
  });

  it("挂载时把自身注册到 context.trackRef", () => {
    const setTrackRef = vi.fn();
    const { container } = render(() => <SliderTrack />, {
      wrapper: wrapper(fakeCtx({ setTrackRef })),
    });

    flush();

    expect(setTrackRef).toHaveBeenCalledTimes(1);
    flush();
    expect(setTrackRef.mock.calls[0]?.[0]).toBe(track(container));
  });

  it("透传 class、classList 与其余属性", () => {
    const { container } = render(
      () => (
        <SliderTrack
          class={["my-track", { "is-full": true, "is-empty": false }]}
          data-testid="track"
        />
      ),
      { wrapper: wrapper(fakeCtx()) },
    );

    flush();

    expect(track(container)).toHaveClass("my-track");
    flush();
    expect(track(container)).toHaveClass("is-full");
    flush();
    expect(track(container)).not.toHaveClass("is-empty");
    flush();
    expect(track(container)).toHaveAttribute("data-testid", "track");
  });
});

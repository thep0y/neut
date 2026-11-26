import { describe, expect, it } from "vitest";
import { createTimePickerChangeEventDetails } from "~/components/time-picker/TimePicker/create-change-event-details";
import { flush } from "solid-js";

describe("createTimePickerChangeEventDetails", () => {
  it("透传 reason / event / trigger", () => {
    const event = new Event("click");
    const trigger = document.createElement("div");

    const details = createTimePickerChangeEventDetails(
      "option-press",
      event,
      trigger,
    );

    flush();

    expect(details.reason).toBe("option-press");
    flush();
    expect(details.event).toBe(event);
    flush();
    expect(details.trigger).toBe(trigger);
  });

  it("不带 event / trigger 时两者都是 undefined", () => {
    const details = createTimePickerChangeEventDetails("keyboard");

    flush();

    expect(details.event).toBeUndefined();
    flush();
    expect(details.trigger).toBeUndefined();
  });

  it("cancel() 立即把 isCanceled 置为 true（getter 语义，不是快照）", () => {
    const details = createTimePickerChangeEventDetails("none");

    flush();

    expect(details.isCanceled).toBe(false);
    details.cancel();
    flush();
    expect(details.isCanceled).toBe(true);
  });

  it("allowPropagation() 独立于 cancel()，互不影响", () => {
    const details = createTimePickerChangeEventDetails("clear");

    details.allowPropagation();
    flush();
    expect(details.isPropagationAllowed).toBe(true);
    flush();
    expect(details.isCanceled).toBe(false);
  });
});

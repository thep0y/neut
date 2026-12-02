// A consumer that anchors a popover to something it does not render (a press
// point standing in for the trigger) has to swap the reference at runtime.
// Without this export the hook is reachable only through ./Popover/Popover.context,
// which is not in the package exports map - so a real app has to reach into the
// dist tree. Found while migrating fluxy to Solid 2.
export { PopoverContext, usePopoverContext } from "./Popover";

export { Popover } from "./Popover";
export type { PopoverProps, PopoverContextValue } from "./Popover";

export { PopoverTrigger } from "./PopoverTrigger";
export type { PopoverTriggerProps } from "./PopoverTrigger";

export { PopoverContent } from "./PopoverContent";
export type { PopoverContentProps, PopoverSide } from "./PopoverContent";

export { PopoverHeader } from "./PopoverHeader";
export { PopoverTitle } from "./PopoverTitle";
export { PopoverDescription } from "./PopoverDescription";

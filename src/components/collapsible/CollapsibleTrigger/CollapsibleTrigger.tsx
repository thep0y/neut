import { useCollapsibleContext } from "../Collapsible";
import type { CollapsibleTriggerProps } from "./CollapsibleTrigger.types";
import { Button } from "~/components/button";
import { callEventHandler, dataBoolean } from "~/utils";

export const CollapsibleTrigger = (props: CollapsibleTriggerProps) => {
  const { open, setOpen, contentId } = useCollapsibleContext();

  const handleClick = (event: MouseEvent) => {
    callEventHandler(props.onClick, event);
    if (event.defaultPrevented) return;
    setOpen(!open());
  };

  return (
    <Button
      {...props}
      data-slot="collapsible-trigger"
      data-panel-open={open() ? "" : undefined}
      aria-expanded={dataBoolean(open())}
      aria-controls={contentId}
      onClick={handleClick}
    />
  );
};

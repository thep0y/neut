import { Label, type LabelProps } from "~/components/label";
import { cn } from "~/utils";

export function SelectLabel(props: LabelProps) {
  return (
    <Label
      {...props}
      class={cn(
        "px-2 py-1.5 text-xs font-medium text-muted-foreground",
        props.class,
      )}
    />
  );
}

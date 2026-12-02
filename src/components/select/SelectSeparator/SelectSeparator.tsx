import { Separator, type SeparatorProps } from "~/components/separator";
import { cn } from "~/utils";

export function SelectSeparator(props: SeparatorProps) {
  return <Separator {...props} class={cn("my-1", props.class)} />;
}

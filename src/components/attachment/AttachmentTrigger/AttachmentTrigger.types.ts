import type { PolymorphicProps } from "~/types";
import type { ValidComponent } from "@solidjs/web";

export type AttachmentTriggerProps<T extends ValidComponent = "button"> =
  PolymorphicProps<T, { type?: "button" | "submit" | "reset" }>;

import { createRequiredContext } from "~/utils/context";
import type { MessageScrollerContextValue } from "./message-scroller.types";

const { Context: MessageScrollerContext, use: useMessageScrollerContext } =
  createRequiredContext<MessageScrollerContextValue>("MessageScrollerProvider");

export { MessageScrollerContext, useMessageScrollerContext };

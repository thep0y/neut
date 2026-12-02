import { createRequiredContext } from "~/utils/context";
import type { DrawerContextValue } from "./Drawer.types";

const { Context: DrawerContext, use: useDrawerContext } =
  createRequiredContext<DrawerContextValue>("Drawer");

export { DrawerContext, useDrawerContext };

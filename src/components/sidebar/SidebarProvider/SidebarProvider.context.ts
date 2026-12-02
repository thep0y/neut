import type { Accessor } from "solid-js";
import { createRequiredContext } from "~/utils/context";

type SidebarContextProps = {
  state: Accessor<"expanded" | "collapsed">;
  open: Accessor<boolean>;
  setOpen: (open: boolean) => void;
  openMobile: Accessor<boolean>;
  setOpenMobile: (open: boolean) => void;
  isMobile: Accessor<boolean>;
  toggleSidebar: () => void;
};

export const { Context: SidebarContext, use: useSidebarBase } =
  createRequiredContext<SidebarContextProps>("SidebarProvider");

export const useSidebar = (component = "SidebarProvider") =>
  useSidebarBase(component);

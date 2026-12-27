import { ComponentPage } from "../examples/shared";
import { scrollArrowsSections } from "../examples/scroll-arrows";

export default function ScrollArrowsPage() {
  return (
    <ComponentPage
      id="scroll-arrows"
      title="Scroll Arrows"
      description="Edge scroll hints for scrollable containers, with optional hover scrolling."
      sections={scrollArrowsSections}
    />
  );
}

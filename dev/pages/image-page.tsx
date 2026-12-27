import { ComponentPage } from "../examples/shared";
import { imageSections } from "../examples/image";

export default function ImagePage() {
  return (
    <ComponentPage
      id="image"
      title="Image"
      description="A next/image-style component with fixed dimensions, fill mode and placeholders."
      sections={imageSections}
    />
  );
}

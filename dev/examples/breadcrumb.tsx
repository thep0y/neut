import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/index";
import type { Section } from "./shared";

function BreadcrumbBasic() {
  return (
    <Breadcrumb aria-label="Breadcrumb basic">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="#">Components</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function BreadcrumbEllipsisExample() {
  return (
    <Breadcrumb aria-label="Breadcrumb with ellipsis">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">Docs</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbEllipsis />
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Components</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export const breadcrumbSections: Section[] = [
  {
    id: "breadcrumb-basic",
    title: "Basic",
    description: "Navigation trail with links and a current page.",
    component: BreadcrumbBasic,
  },
  {
    id: "breadcrumb-ellipsis",
    title: "With Ellipsis",
    description: "Collapse long paths with an ellipsis.",
    component: BreadcrumbEllipsisExample,
  },
];

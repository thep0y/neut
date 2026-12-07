import { omit, merge } from "solid-js";
import type { PaginationLinkProps } from "./PaginationLink.types";
import { cn, dataBoolean } from "~/utils";
import { Button } from "~/components/button";

export const PaginationLink = (props: PaginationLinkProps) => {
  const merged = merge({ size: "md" } as const, props);

  // props 是 page/children 的判别联合，merge 后省略出来的类型与 Button 的
  // 多态 props 无法直接对齐（id 等属性含 RemoveAttribute），这里沿用原有的
  // 类型断言；运行期只是把剩余属性透传给 <Button>。
  const others = omit(merged, "size", "isActive", "class", "page", "children");

  return (
    <Button
      component="a"
      variant={merged.isActive ? "outline" : "ghost"}
      size={props.size ?? "md"}
      aria-current={merged.isActive ? "page" : undefined}
      data-slot="pagination-link"
      data-active={dataBoolean(merged.isActive)}
      class={[cn(merged.class)]}
      icon={merged.page === undefined ? undefined : String(merged.page)}
      aria-label={
        merged.page !== undefined && !merged.children
          ? `Page ${merged.page}`
          : undefined
      }
      {...(others as unknown as Record<string, unknown>)}
    >
      {merged.page === undefined && merged.children}
    </Button>
  );
};

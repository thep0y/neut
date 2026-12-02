import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearToastHistory,
  getToasts,
  removeToast,
  toast,
  useSonner,
} from "~/components/toast/state/toast";
import { flush } from "solid-js";

function latest() {
  return getToasts()[0];
}

afterEach(() => {
  for (const item of [...getToasts()]) removeToast(item.id);
  clearToastHistory();
});

describe("toast 基础入口", () => {
  it("toast(message) 把消息落成 title 并默认可关闭", () => {
    const id = toast("已保存");

    flush();

    expect(latest()).toMatchObject({ id, title: "已保存", dismissible: true });
  });

  it("透传外部配置", () => {
    toast("已保存", { description: "草稿已同步", duration: 2500 });

    flush();

    expect(latest()).toMatchObject({
      description: "草稿已同步",
      duration: 2500,
    });
  });

  it.each([
    ["success", "success"],
    ["info", "info"],
    ["warning", "warning"],
    ["error", "error"],
    ["loading", "loading"],
  ] as const)("toast.%s 生成对应 type", (method, type) => {
    toast[method]("消息");

    flush();

    expect(latest()).toMatchObject({ type, title: "消息" });
  });

  it("toast.message 与 toast() 等价", () => {
    toast.message("消息");

    flush();

    expect(latest().type).toBeUndefined();
    flush();
    expect(latest().title).toBe("消息");
  });
});

describe("toast.custom", () => {
  it("把生成的 id 传给 jsx 工厂", () => {
    const jsx = vi.fn((id: string) => `自定义 ${id}`);

    const id = toast.custom(jsx);

    flush();

    expect(jsx).toHaveBeenCalledWith(id);
    flush();
    expect(latest().jsx).toBe(`自定义 ${id}`);
  });

  it("指定 id 时使用指定的 id", () => {
    const jsx = vi.fn((id: string) => `自定义 ${id}`);

    const id = toast.custom(jsx, { id: "fixed" });

    flush();

    expect(id).toBe("fixed");
    flush();
    expect(jsx).toHaveBeenCalledWith("fixed");
  });
});

describe("toast 移除入口", () => {
  it("toast.dismiss(id) 只标记该条", () => {
    const a = toast("一");
    toast("二");

    toast.dismiss(a);

    flush();

    expect(getToasts().find((item) => item.id === a)?.delete).toBe(true);
  });

  it("toast.dismiss() 标记全部", () => {
    toast("一");
    toast("二");

    toast.dismiss();

    flush();

    expect(getToasts().every((item) => item.delete)).toBe(true);
  });

  it("toast.remove(id) 真正移除", () => {
    const a = toast("一");
    toast("二");

    toast.remove(a);

    flush();

    expect(getToasts()).toHaveLength(1);
    flush();
    expect(getToasts()[0].title).toBe("二");
  });

  it("toast.getToasts 暴露当前列表，getHistory 暴露已移除记录", () => {
    const id = toast("一");

    flush();

    expect(toast.getToasts()).toBe(getToasts());
    flush();
    expect(useSonner().toasts).toBe(getToasts());
    flush();
    expect(toast.getHistory()).toEqual([]);

    toast.remove(id);
    flush();

    expect(toast.getHistory().map((item) => item.id)).toEqual([id]);
  });
});

describe("toast.promise", () => {
  it("有 loading 配置时先创建 loading 并返回其 id", () => {
    const promise = toast.promise(Promise.resolve("ok"), {
      loading: "加载中",
      success: "成功",
    });

    flush();

    expect(getToasts()).toHaveLength(1);
    flush();
    expect(getToasts()[0]).toMatchObject({
      id: promise,
      type: "loading",
      title: "加载中",
    });
  });

  it("完全没有配置时返回 undefined（运行时行为，返回类型按历史约定是 string）", () => {
    flush();
    expect(toast.promise(Promise.resolve("ok"))).toBeUndefined();
    flush();
    expect(getToasts()).toHaveLength(0);
  });
});

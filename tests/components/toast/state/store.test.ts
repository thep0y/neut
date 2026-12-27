import { afterEach, describe, expect, it } from "vitest";
import {
  clearToastHistory,
  createToast,
  createToastStore,
  dismissToast,
  getHistory,
  getToasts,
  removeToast,
  useSonner,
} from "~/components/toast/state/store";
import { flush } from "solid-js";

function ids() {
  return getToasts().map((item) => item.id);
}

afterEach(() => {
  for (const item of [...getToasts()]) removeToast(item.id);
  clearToastHistory();
});

describe("createToastStore", () => {
  it("每个实例独立，互不污染全局单例", () => {
    const first = createToastStore();
    const second = createToastStore();
    const id = first.createToast({ message: "请求 A" });
    flush();

    expect(first.getToasts().map((item) => item.id)).toEqual([id]);
    expect(second.getToasts()).toEqual([]);
    expect(getToasts().some((item) => item.id === id)).toBe(false);

    first.removeToast(id);
    flush();
    expect(first.getHistory().map((item) => item.id)).toEqual([id]);
  });
});

describe("store 读取入口", () => {
  it("useSonner / getToasts 暴露同一个当前列表", () => {
    flush();
    expect(useSonner().toasts).toBe(getToasts());
  });

  it("getHistory 只记录已移除的 toast（新 → 旧）", () => {
    const first = createToast({ message: "一" });
    const second = createToast({ message: "二" });
    flush();
    expect(getHistory().map((item) => item.id)).toEqual([]);

    removeToast(first);
    flush();
    expect(getHistory().map((item) => item.id)).toEqual([first]);

    removeToast(second);
    flush();
    expect(getHistory().map((item) => item.id)).toEqual([second, first]);
  });
});

describe("createToast", () => {
  it("未指定 id 时自动生成，并把 message 落成 title", () => {
    const id = createToast({ message: "已保存" });

    flush();

    expect(id).not.toBe("");
    flush();
    expect(getToasts()).toHaveLength(1);
    flush();
    expect(getToasts()[0]).toMatchObject({
      id,
      title: "已保存",
      dismissible: true,
    });
  });

  it("指定 id 时沿用该 id", () => {
    createToast({ id: "fixed", message: "已保存" });

    flush();

    expect(ids()).toEqual(["fixed"]);
  });

  it("新增 toast 只追加内部数组，已有 toast 对象身份不变", () => {
    createToast({ id: "a", message: "一" });
    flush();
    const first = getToasts()[0]!;

    createToast({ id: "b", message: "二" });
    flush();

    // 对外仍是"新在前"；但内部是追加，旧对象仍是同一个 store 代理，
    // 不会被 index 0 的新对象替换（IMMUTABLE_UPDATE_IN_STORE 的来源）。
    expect(ids()).toEqual(["b", "a"]);
    expect(getToasts()[1]).toBe(first);
  });

  it("新 toast 插到队首（新的在前）", () => {
    createToast({ id: "a", message: "一" });
    createToast({ id: "b", message: "二" });

    flush();

    expect(ids()).toEqual(["b", "a"]);
  });

  it("透传外部数据字段", () => {
    createToast({
      id: "a",
      message: "已保存",
      type: "success",
      description: "草稿已同步",
      duration: 1500,
    });

    flush();

    expect(getToasts()[0]).toMatchObject({
      type: "success",
      description: "草稿已同步",
      duration: 1500,
    });
  });

  it("dismissible 显式传 false 时保留 false", () => {
    createToast({ id: "a", message: "一", dismissible: false });

    flush();

    expect(getToasts()[0].dismissible).toBe(false);
  });

  it("同 id 再次创建时原地更新，不新增条目", () => {
    createToast({ id: "a", message: "一" });
    createToast({ id: "a", message: "二" });

    flush();

    expect(ids()).toEqual(["a"]);
    flush();
    expect(getToasts()[0].title).toBe("二");
    flush();
    expect(getToasts().length).toBe(1);
  });

  it("同 id 更新时 message 缺省则保留原标题", () => {
    createToast({ id: "a", message: "一", type: "info" });
    createToast({ id: "a", description: "补充说明" });

    flush();

    expect(getToasts()[0].title).toBe("一");
    flush();
    expect(getToasts()[0].description).toBe("补充说明");
  });

  it("同 id 更新时保留 dismissible:false，显式传入 true 才覆盖", () => {
    createToast({ id: "a", message: "一", dismissible: false });
    flush();

    createToast({ id: "a", message: "二" });
    flush();
    expect(getToasts()[0].dismissible).toBe(false);

    createToast({ id: "a", message: "三", dismissible: true });
    flush();
    expect(getToasts()[0].dismissible).toBe(true);
  });

  it("message 缺省且无可更新条目时 title 保持 undefined", () => {
    const id = createToast({});
    flush();

    expect(getToasts()[0]?.id).toBe(id);
    expect(getToasts()[0]?.title).toBeUndefined();
    expect(getToasts()[0]?.dismissible).toBe(true);
  });
});

describe("dismissToast", () => {
  it("指定 id 时只标记该条为待删除", () => {
    createToast({ id: "a", message: "一" });
    createToast({ id: "b", message: "二" });

    const returned = dismissToast("a");

    flush();

    expect(returned).toBe("a");
    flush();
    expect(getToasts()[1]).toMatchObject({ id: "a", delete: true });
    flush();
    expect(getToasts()[0].delete).toBeUndefined();
  });

  it("不传 id 时标记全部", () => {
    createToast({ id: "a", message: "一" });
    createToast({ id: "b", message: "二" });

    dismissToast();

    flush();

    expect(getToasts().every((item) => item.delete)).toBe(true);
  });

  it("id 不存在时不做任何改动", () => {
    createToast({ id: "a", message: "一" });

    dismissToast("missing");

    flush();

    expect(getToasts()).toHaveLength(1);
    flush();
    expect(getToasts()[0].delete).toBeUndefined();
  });
});

describe("removeToast", () => {
  it("按 id 真正移除", () => {
    createToast({ id: "a", message: "一" });
    createToast({ id: "b", message: "二" });

    removeToast("a");

    flush();

    expect(ids()).toEqual(["b"]);
  });

  it("id 不存在时是空操作", () => {
    createToast({ id: "a", message: "一" });

    removeToast("missing");

    flush();

    expect(ids()).toEqual(["a"]);
  });
});

describe("同 id 复活", () => {
  it("dismiss 后重新 createToast 会清掉 delete 标记", () => {
    const id = createToast({ id: "revive", message: "一" });
    dismissToast(id);
    flush();

    expect(getToasts().find((toast) => toast.id === id)?.delete).toBe(true);

    createToast({ id, message: "二" });
    flush();

    const toast = getToasts().find((item) => item.id === id);
    expect(toast?.delete).toBe(false);
    expect(toast?.title).toBe("二");
  });
});

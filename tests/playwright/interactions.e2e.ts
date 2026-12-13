import { expect, test } from "@playwright/test";

/**
 * 针对 2026-12-08 修复批次的真实浏览器回归：
 * Field label 焦点、Combobox 选择/Escape、Calendar 选中、Resizable 拖拽、
 * Sidebar 折叠、Tooltip Escape。jsdom 不跑布局，这些路径只在 Chromium 里验证。
 */
test("修复回归：field/select/combobox/calendar/resizable/sidebar/tooltip", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/field");
  await page.locator('label[for="field-name"]').click();
  await expect(page.locator("#field-name")).toBeFocused();
  await expect(
    page.locator('[data-slot="field"][data-invalid="true"]'),
  ).toHaveCount(1);

  await page.goto("/combobox");
  const input = page.getByPlaceholder("Select a framework").first();
  await input.click();
  await expect(
    page.locator('[data-slot="combobox-content"]').first(),
  ).toBeVisible();
  await page.getByRole("option", { name: "SvelteKit" }).first().click();
  await expect(input).toHaveValue("SvelteKit");
  await input.press("Escape");
  await expect(page.locator('[data-slot="combobox-content"]')).toHaveCount(0);

  await page.goto("/select");
  const selectTrigger = page.locator('[data-slot="select-trigger"]').first();
  await selectTrigger.click();
  await page.getByRole("option", { name: "Banana" }).first().click();
  await expect(selectTrigger).toContainText("Banana");
  await selectTrigger.click();
  await expect(page.getByRole("option", { name: "Banana" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(selectTrigger).toContainText("Banana");

  await page.goto("/calendar");
  const grid = page.locator('[role="grid"]').first();
  const day = grid.locator("button[data-day]:not([disabled])").first();
  await day.click();
  await expect(
    grid.locator('[role="gridcell"][aria-selected="true"]'),
  ).toHaveCount(1);

  await page.goto("/resizable");
  const handle = page.locator('[data-slot="resizable-handle"]').first();
  const panel = page.locator('[data-slot="resizable-panel"]').first();
  const before = (await panel.boundingBox())!.width;
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2, {
    steps: 8,
  });
  await page.mouse.up();
  const after = (await panel.boundingBox())!.width;
  expect(after - before).toBeGreaterThan(20);

  await page.goto("/sidebar");
  const sidebar = page.locator('[data-slot="sidebar"]').first();
  await expect(sidebar).toHaveAttribute("data-state", "expanded");
  const trigger = page.locator('[data-slot="sidebar-trigger"]:visible').first();
  if (await trigger.count()) await trigger.click();
  else await page.keyboard.press("Control+b");
  await expect(sidebar).toHaveAttribute("data-state", "collapsed");

  await page.goto("/tooltip");
  await page.locator('[data-slot="tooltip-trigger"]:visible').first().hover();
  await expect(
    page.locator('[data-slot="tooltip-content"]').first(),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-slot="tooltip-content"]')).toHaveCount(0, {
    timeout: 2_000,
  });

  expect(errors).toEqual([]);
});

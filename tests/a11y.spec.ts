import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const route of ['/', '/research/', '/research/specola/', '/publications/']) {
  test(`${route} has no serious or critical accessibility violations`, async ({ page }, info) => {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    const result = await new AxeBuilder({ page }).analyze();
    await info.attach('axe', { body: JSON.stringify(result, null, 2), contentType: 'application/json' });
    expect(result.violations.filter(v => ['serious', 'critical'].includes(v.impact!))).toEqual([]);
  });
}

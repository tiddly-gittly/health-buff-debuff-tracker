import { expect, test } from '@playwright/test';
import { gotoWithRetry } from './helpers';

const medicine = 'Playwright Medicine';
const log = `$:/plugins/linonetwo/health-buff-debuff-tracker/medicine-checkin-log/${medicine}`;

test('the filter documentation and its caption follow the wiki language', async ({ page }) => {
  await gotoWithRetry(page, '/');
  const doc = '$:/plugins/linonetwo/health-buff-debuff-tracker/docs/activitylogrecords-filter';
  await page.evaluate(title => {
    $tw.wiki.setText('$:/layout', 'text', undefined, '');
    $tw.wiki.addTiddler({ title: 'Docs', text: `<span class="doc-caption">{{${title}!!caption}}</span>\n\n{{${title}}}` });
    $tw.wiki.addTiddler({ title: '$:/StoryList', list: ['Docs'] });
  }, doc);
  const article = page.locator('[data-tiddler-title="Docs"]');
  for (const [language, caption, heading] of [['en-GB', 'filter', 'Row fields'], ['zh-Hans', '筛选器', '输出字段']]) {
    await page.evaluate(language => $tw.wiki.setText('$:/language', 'text', undefined, `$:/languages/${language}`), language);
    await expect(article.locator('.doc-caption')).toHaveText(`activitylogrecords[] ${caption}`);
    await expect(article.getByRole('heading', { name: heading })).toBeVisible();
  }
});

test('medicine history opens before the first check-in and supplies calendar records', async ({ page }) => {
  await gotoWithRetry(page, '/');
  await page.evaluate(({ medicine, log }) => {
    $tw.wiki.setText('$:/layout', 'text', undefined, '');
    $tw.wiki.deleteTiddler(log);
    $tw.wiki.addTiddler({ title: medicine, caption: 'Medicine M', tags: ['$:/tags/HealthTracker/Medicine'] });
    $tw.wiki.addTiddler({ title: 'Medicine Test Panel', text: '{{$:/plugins/linonetwo/health-buff-debuff-tracker/components/MedicineCheckinPanel}}' });
    $tw.wiki.addTiddler({ title: '$:/StoryList', list: ['Medicine Test Panel'] });
  }, { medicine, log });
  const panel = page.locator('[data-tiddler-title="Medicine Test Panel"]');
  const link = panel.getByRole('link', { name: 'Medicine M' });
  const card = link.locator('..');
  await expect(link).toHaveAttribute('title', /Open History|打开历史|查看历史/);
  await expect(card.getByRole('button', { name: /Medicine M/ })).toBeVisible();
  await expect(card.locator('canvas')).toBeVisible();
  expect(await card.locator('.health-buff-debuff-tracker-checkin-card').evaluate(element => element.clientHeight >= element.querySelector('canvas')!.clientHeight)).toBe(true);
  await link.click();
  const history = page.locator(`[data-tiddler-title="${log}"]`);
  await expect(history.locator('.health-buff-debuff-tracker-medicine-history-panel')).toBeVisible();
  const formats = history.getByRole('button', { name: /选择记录格式|Choose log format/ });
  const modal = page.locator('.tc-modal');
  await formats.click();
  await expect(modal.getByRole('button', { name: /切换到时间戳|Use timestamps/ })).toBeVisible();
  await expect(modal.getByRole('button', { name: /切换到每日次数|Use daily counts/ })).toHaveCount(0);
  await modal.getByRole('button', { name: /^(关闭|close)$/i }).click();
  expect(await page.evaluate(title => $tw.wiki.tiddlerExists(title), log)).toBe(false);
  await card.locator('.health-buff-debuff-tracker-checkin-btn').click();
  const events = () =>
    page.evaluate(logTitle => {
      const source = $tw.wiki.getTiddler('$:/plugins/linonetwo/health-buff-debuff-tracker/calendar/MedicineCheckins')!;
      return $tw.wiki.filterTiddlers(source.getFieldString('filter'))
        .map(text => JSON.parse(text) as { title: string; allDay: boolean })
        .filter(event => event.title === logTitle);
    }, log);
  expect(await events()).toMatchObject([{ allDay: true, extendedProps: { activityLabel: 'Medicine M', activityCount: 1 } }]);
  await formats.click();
  await modal.getByRole('button', { name: /切换到时间戳|Use timestamps/ }).click();
  await modal.getByRole('button', { name: /^(关闭|close)$/i }).click();
  await card.locator('.health-buff-debuff-tracker-checkin-btn').click();
  expect(await events()).toMatchObject([{ allDay: true }, { allDay: false }]);
  const rows = await page.evaluate(title => $tw.wiki.filterTiddlers(`[[${title}]activitylogrecords[]]`)[0], log);
  expect(JSON.parse(rows)).toMatchObject([{ title: expect.stringMatching(/ \d\d:\d\d$/) }, { title: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) }]);
  await page.evaluate(title => $tw.wiki.addTiddler({ title: '$:/StoryList', list: [title] }), medicine);
  await expect(page.locator('.health-buff-debuff-tracker-medicine-view-body .health-buff-debuff-tracker-dynamic-table canvas').first()).toBeVisible();
});

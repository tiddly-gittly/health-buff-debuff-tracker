import { expect, test } from '@playwright/test';
import { gotoWithRetry } from './helpers';

const medicine = 'Playwright Medicine';
const log = `$:/plugins/linonetwo/health-buff-debuff-tracker/medicine-checkin-log/${medicine}`;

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
  await expect(card.locator('canvas')).toBeVisible();
  await link.click();
  const history = page.locator(`[data-tiddler-title="${log}"]`);
  await expect(history.locator('.health-buff-debuff-tracker-medicine-history-panel')).toBeVisible();
  await card.locator('.health-buff-debuff-tracker-checkin-btn').click();
  const events = () =>
    page.evaluate(logTitle => {
      const source = $tw.wiki.getTiddler('$:/plugins/linonetwo/health-buff-debuff-tracker/calendar/MedicineCheckins')!;
      return $tw.wiki.filterTiddlers(source.getFieldString('filter'))
        .map(text => JSON.parse(text) as { title: string; allDay: boolean })
        .filter(event => event.title === logTitle);
    }, log);
  expect(await events()).toMatchObject([{ allDay: true, extendedProps: { activityLabel: 'Medicine M', activityCount: 1 } }]);
  await history.getByRole('button', { name: /选择记录格式|Choose log format/ }).click();
  const modal = page.locator('.tc-modal');
  await modal.getByRole('button', { name: /切换到时间戳|Use timestamps/ }).click();
  await modal.getByRole('button', { name: /^(关闭|close)$/i }).click();
  await card.locator('.health-buff-debuff-tracker-checkin-btn').click();
  expect(await events()).toMatchObject([{ allDay: true }, { allDay: false }]);
  const rows = await page.evaluate(title => $tw.wiki.filterTiddlers(`[[${title}]activitylogrecords[]]`)[0], log);
  expect(JSON.parse(rows)).toMatchObject([{ title: expect.stringMatching(/ \d\d:\d\d$/) }, { title: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) }]);
});

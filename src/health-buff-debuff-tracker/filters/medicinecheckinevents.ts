import type { IFilterOperator } from 'tiddlywiki';

const logPrefix = '$:/plugins/linonetwo/health-buff-debuff-tracker/medicine-checkin-log/';

/** Display the medicine caption, but keep the log as the calendar event's navigation target. */
export const medicinecheckinevents = ((source, { operands, suffix }) => {
  const results: string[] = [];
  const [start, end] = operands;
  const mode = suffix === 'titles' || suffix === 'timestamps' ? `:${suffix}` : '';
  source((medicine, title) => {
    const widget = $tw.rootWidget.makeFakeWidgetWithVariables({
      log: logPrefix + title,
      label: medicine?.getFieldString('caption') || title,
      start,
      end,
    });
    for (const record of $tw.wiki.filterTiddlers(`[<log>activityevents${mode}<start>,<end>,<label>]`, widget)) {
      results.push(record);
    }
  });
  return results;
}) satisfies IFilterOperator;

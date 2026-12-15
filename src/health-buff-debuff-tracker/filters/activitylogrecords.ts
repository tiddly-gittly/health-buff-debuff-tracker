import type { IFilterOperator } from 'tiddlywiki';

interface ILogEvent {
  id: string;
  start: string;
  allDay: boolean;
  extendedProps: { activityCount: number };
}

/** Adapt the public activityevents filter to $basic-table, newest first. */
export const activitylogrecords = ((source) => {
  const results: string[] = [];
  source((_tiddler, title) => {
    const widget = $tw.rootWidget.makeFakeWidgetWithVariables({ log: title });
    const events = $tw.wiki.filterTiddlers('[<log>activityevents[]]', widget);
    const rows = events.reverse().map(record => {
      const { id, allDay, start, extendedProps: { activityCount: count } } = JSON.parse(record) as ILogEvent;
      const date = new Date(start);
      return {
        title: allDay ? start : $tw.utils.formatDateString(date, 'YYYY-0MM-0DD 0hh:0mm'),
        key: id,
        value: String(allDay ? count : date.getTime()),
        count,
        timestamp: start,
      };
    });
    results.push(JSON.stringify(rows));
  });
  return results;
}) satisfies IFilterOperator;

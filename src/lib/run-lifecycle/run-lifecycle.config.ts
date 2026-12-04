export const LIFECYCLE_MESSAGES = {
  eventsAfterRunEnd: (count: number): string =>
    `${count} event${count === 1 ? '' : 's'} follow run-end, so the log was not closed when the report was made`,
} as const;

export const SUMMARY_RULE_MESSAGES = {
  skipInAgentMode: (level: string): string => `level ${level} is skipped in an agent run`,
  canaryWithoutMarker: (level: string): string => `level ${level} has a canary outcome but defines no canary marker`,
  skipWithAllAttempts: (level: string): string => `level ${level} is skipped after using every attempt`,
  helpdeskOnIncompleteRun: 'the helpdesk is credited on an incomplete run',
  unknownLevel: (level: string): string => `level ${level} is not in the course`,
} as const;

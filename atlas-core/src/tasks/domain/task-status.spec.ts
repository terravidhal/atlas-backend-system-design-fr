import { TASK_STATUSES, isTaskStatus } from './task-status.js';

describe('task status', () => {
  it('accepts every declared status', () => {
    for (const status of TASK_STATUSES) {
      expect(isTaskStatus(status)).toBe(true);
    }
  });

  it('rejects an unknown value', () => {
    expect(isTaskStatus('archived')).toBe(false);
    expect(isTaskStatus(42)).toBe(false);
    expect(isTaskStatus(null)).toBe(false);
  });
});

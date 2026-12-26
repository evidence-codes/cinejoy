import { formatBytes, formatDuration, ratio } from '@/utils/format';

test('formatBytes uses decimal units and rolls over at 1000', () => {
  expect(formatBytes(0)).toBe('0 MB');
  expect(formatBytes(NaN)).toBe('0 MB');
  expect(formatBytes(582e6)).toBe('582 MB');
  expect(formatBytes(2.8e9)).toBe('2.8 GB');
  expect(formatBytes(999.9e6)).toBe('1.0 GB');
});

test('formatDuration carries rounded minutes into hours', () => {
  expect(formatDuration(9960)).toBe('2h 46m');
  expect(formatDuration(3599)).toBe('1h 0m');
});

test('ratio clamps and tolerates an unknown total', () => {
  expect(ratio(5, null)).toBe(0);
  expect(ratio(15, 10)).toBe(1);
});

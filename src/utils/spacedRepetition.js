export const reviewIntervals = {
  1: 60 * 60 * 1000,
  2: 24 * 60 * 60 * 1000,
  3: 3 * 24 * 60 * 60 * 1000,
  4: 7 * 24 * 60 * 60 * 1000,
  5: 14 * 24 * 60 * 60 * 1000,
  6: 30 * 24 * 60 * 60 * 1000
};

export function getNextReviewAt(level) {
  const interval = reviewIntervals[level] || reviewIntervals[1];
  return Date.now() + interval;
}

export function getCountdownText(nextReviewAt) {
  if (!nextReviewAt) return 'Chưa có lịch ôn lại';
  const diff = nextReviewAt - Date.now();
  if (diff <= 0) return 'Chờ ôn ngay';
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return `${hours}h:${minutes.toString().padStart(2, '0')}m:${seconds.toString().padStart(2, '0')}s`;
}

export function buildMemoryChart(words) {
  const levels = [1, 2, 3, 4, 5, 6];
  return levels.map((level) => ({ level, count: words.filter((word) => word.memoryLevel === level).length }));
}

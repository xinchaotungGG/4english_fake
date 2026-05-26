/**
 * Compute learning statistics for a single vocabulary set.
 * Uses word-level data as the single source of truth.
 */
export function getSetStats(vocabularySet) {
  const words = vocabularySet?.words || [];
  const totalWords = words.length;

  const learnedWords = words.filter((w) => w.memoryLevel > 0 && !w.isSkipped);
  const skippedWords = words.filter((w) => w.isSkipped === true);
  const unlearnedWords = words.filter((w) => (w.memoryLevel || 0) === 0 && !w.isSkipped);

  const learnedCount = learnedWords.length;
  const skippedCount = skippedWords.length;
  const unlearnedCount = unlearnedWords.length;
  const starredCount = words.filter((w) => w.isStarred === true).length;

  const progressPercent =
    totalWords > 0 ? Math.round((learnedCount / totalWords) * 100) : 0;

  const memoryStats = {
    level1: words.filter((w) => w.memoryLevel === 1).length,
    level2: words.filter((w) => w.memoryLevel === 2).length,
    level3: words.filter((w) => w.memoryLevel === 3).length,
    level4: words.filter((w) => w.memoryLevel === 4).length,
    level5: words.filter((w) => w.memoryLevel === 5).length,
    mastered: words.filter((w) => w.memoryLevel >= 6).length,
  };

  return {
    totalWords,
    learnedCount,
    skippedCount,
    starredCount,
    unlearnedCount,
    progressPercent,
    memoryStats,
    skippedWords,
  };
}

/**
 * Compute combined statistics across multiple vocabulary sets.
 */
export function getCombinedStats(sets) {
  const allWords = (sets || []).flatMap((set) => set?.words || []);
  const totalWords = allWords.length;

  const learnedCount = allWords.filter((w) => w.memoryLevel > 0 && !w.isSkipped).length;
  const skippedCount = allWords.filter((w) => w.isSkipped === true).length;
  const unlearnedCount = allWords.filter((w) => (w.memoryLevel || 0) === 0 && !w.isSkipped).length;
  const starredCount = allWords.filter((w) => w.isStarred === true).length;

  const progressPercent =
    totalWords > 0 ? Math.round((learnedCount / totalWords) * 100) : 0;

  const memoryStats = {
    level1: allWords.filter((w) => w.memoryLevel === 1).length,
    level2: allWords.filter((w) => w.memoryLevel === 2).length,
    level3: allWords.filter((w) => w.memoryLevel === 3).length,
    level4: allWords.filter((w) => w.memoryLevel === 4).length,
    level5: allWords.filter((w) => w.memoryLevel === 5).length,
    mastered: allWords.filter((w) => w.memoryLevel >= 6).length,
  };

  return {
    totalWords,
    learnedCount,
    skippedCount,
    starredCount,
    unlearnedCount,
    progressPercent,
    memoryStats,
  };
}

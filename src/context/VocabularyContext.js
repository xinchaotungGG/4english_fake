import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
// import { vocabularySets as defaultVocabularySets } from '../data/vocabularyData';
import { getNextReviewAt, reviewIntervals } from '../utils/spacedRepetition';
import { saveAllVocabularyNotes } from '../utils/saveNote';

const STORAGE_KEY = '@4english:vocabularySets';
const VocabularyContext = createContext(null);

export function useVocabulary() {
  return useContext(VocabularyContext);
}

export function VocabularyProvider({ children }) {
  const [vocabularySets, setVocabularySets] = useState([]);
  const [loading, setLoading] = useState(true);
  const vocabularySetsRef = useRef([]);

  useEffect(() => {
    loadStoredVocabulary();
  }, []);

  async function loadStoredVocabulary() {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored !== null) {
        const parsed = JSON.parse(stored);
        const sets = Array.isArray(parsed) ? parsed : [];
        vocabularySetsRef.current = sets;
        setVocabularySets(sets);
      } else {
        vocabularySetsRef.current = [];
        setVocabularySets([]);
      }
    } catch (error) {
      console.warn('Load storage error', error);
    } finally {
      setLoading(false);
    }
  }

  async function persistSets(updatedSets) {
    vocabularySetsRef.current = updatedSets;
    setVocabularySets(updatedSets);

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSets));
      // Sync .md note files to local filesystem (fire-and-forget)
      saveAllVocabularyNotes(updatedSets);
    } catch (error) {
      console.warn('Save storage error', error);
      loadStoredVocabulary();
    }
  }

  function getSetById(setId) {
    return vocabularySets.find((set) => set.id === setId);
  }

  function getLearningSession(setIds, limit = 5) {
    const ids = Array.isArray(setIds) ? setIds : [setIds];
    const allWords = ids.flatMap((id) => {
      const set = getSetById(id);
      if (!set) return [];
      return set.words.map((word) => ({ ...word, setId: set.id }));
    });

    if (!allWords.length) return [];

    const now = Date.now();
    const dueWords = allWords.filter(
      (word) => !word.isSkipped && (word.nextReviewAt === null || word.nextReviewAt <= now)
    );
    const otherWords = allWords.filter((word) => !word.isSkipped && !dueWords.includes(word));
    return dueWords.slice(0, limit).concat(otherWords.slice(0, Math.max(0, limit - dueWords.length)));
  }

  function getSkippedWords() {
    return vocabularySets.flatMap((set) =>
      set.words
        .filter((word) => word.isSkipped)
        .map((word) => ({ ...word, setId: set.id, setTitle: set.title }))
    );
  }

  function getRecentWords() {
    return vocabularySets
      .flatMap((set) =>
        set.words
          .filter((word) => word.lastLearnedAt)
          .map((word) => ({ ...word, setId: set.id, setTitle: set.title }))
      )
      .sort((a, b) => b.lastLearnedAt - a.lastLearnedAt)
      .slice(0, 5);
  }

  function updateWord(setId, wordId, patch) {
    const updated = vocabularySetsRef.current.map((set) => {
      if (set.id !== setId) return set;
      return {
        ...set,
        words: set.words.map((word) =>
          word.id === wordId
            ? {
                ...word,
                ...patch,
                lastLearnedAt: patch.lastLearnedAt ?? word.lastLearnedAt
              }
            : word
        )
      };
    });
    persistSets(updated);
  }

  function saveWord(setId, wordId) {
    const set = getSetById(setId);
    if (!set) return;
    const updated = vocabularySetsRef.current.map((item) => {
      if (item.id !== setId) return item;
      return {
        ...item,
        words: item.words.map((word) =>
          word.id === wordId ? { ...word, isSaved: !word.isSaved } : word
        )
      };
    });
    persistSets(updated);
  }

  function skipWord(setId, wordId) {
    updateWord(setId, wordId, { isSkipped: true, lastLearnedAt: Date.now() });
  }

  function markLearned(setId, wordId, success) {
    const set = getSetById(setId);
    if (!set) return;
    const word = set.words.find((item) => item.id === wordId);
    if (!word) return;
    const nextLevel = success ? Math.min((word.memoryLevel || 0) + 1, 6) : 1;
    const nextReviewAt = success ? getNextReviewAt(nextLevel) : Date.now() + 10 * 60 * 1000;
    updateWord(setId, wordId, {
      memoryLevel: nextLevel,
      nextReviewAt,
      isSkipped: false,
      isSaved: true,
      lastLearnedAt: Date.now()
    });
  }

  function setDownloaded(setId) {
    const updated = vocabularySetsRef.current.map((item) =>
      item.id === setId ? { ...item, isDownloaded: true } : item
    );
    persistSets(updated);
  }

  function createSet(setData) {
    persistSets([...vocabularySetsRef.current, setData]);
  }

  function deleteSet(setId) {
    const updated = vocabularySetsRef.current.filter((set) => set.id !== setId);
    persistSets(updated);
  }

  async function clearAllSets() {
    persistSets([]);
  }

  const value = useMemo(
    () => ({
      vocabularySets,
      loading,
      getSetById,
      getLearningSession,
      getSkippedWords,
      getRecentWords,
      saveWord,
      skipWord,
      markLearned,
      setDownloaded,
      createSet,
      deleteSet,
      clearAllSets,
      updateWord
    }),
    [vocabularySets, loading]
  );

  return <VocabularyContext.Provider value={value}>{children}</VocabularyContext.Provider>;
}

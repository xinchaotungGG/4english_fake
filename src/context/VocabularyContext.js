import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getNextReviewAt } from '../utils/spacedRepetition';
import { saveAllVocabularyNotes } from '../utils/saveNote';
import { migrateSetWordsPOS, normalizeVocabularyWord, splitVietnameseMeanings } from '../utils/vocabularyUtils';
import { listenAuthState } from '../services/authService';
import {
  deleteVocabularySetFromCloud,
  deleteWordFromCloud,
  listenSettingsFromCloud,
  listenVocabularySetsFromCloud,
  loadSettingsFromCloud,
  loadVocabularySetsFromCloud,
  migrateLocalDataToCloud,
  saveReviewHistoryToCloud,
  saveSettingsToCloud,
  saveUserProfileToCloud,
  saveVocabularySetToCloud,
  saveWordToCloud,
  updateVocabularySetInCloud,
  updateVocabularySetStatsInCloud,
  updateWordProgressInCloud
} from '../services/cloudStorageService';

const LOCAL_SETS_KEY = '@4english:vocabularySets';
const LOCAL_SETTINGS_KEY = '@4english:settings';
const LOCAL_HISTORY_KEY = '@4english:reviewHistory';
const CLOUD_CACHE_PREFIX = '@4english:cloudCache:';
const CLOUD_SETTINGS_PREFIX = '@4english:cloudSettings:';
const DEFAULT_SETTINGS = {
  theme: 'light',
  selectedSets: [],
  dailyGoal: 10,
  soundEnabled: true
};
const VocabularyContext = createContext(null);

function isBrowserOnline() {
  return typeof window === 'undefined' || !window.navigator ? true : window.navigator.onLine;
}

function parseStoredArray(raw) {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch (error) {
    console.warn('Load storage error', error);
    return [];
  }
}

function parseStoredObject(raw) {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    return value && typeof value === 'object' ? value : null;
  } catch (error) {
    console.warn('Load storage error', error);
    return null;
  }
}

export function useVocabulary() {
  return useContext(VocabularyContext);
}

export function VocabularyProvider({ children }) {
  const [vocabularySets, setVocabularySets] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('local');
  const [isOnline, setIsOnline] = useState(isBrowserOnline);
  const [hasLocalDataToMigrate, setHasLocalDataToMigrate] = useState(false);
  const vocabularySetsRef = useRef([]);
  const settingsRef = useRef(DEFAULT_SETTINGS);
  const userRef = useRef(null);
  const cloudUnsubscribeRef = useRef(null);
  const settingsUnsubscribeRef = useRef(null);
  const migrationPendingRef = useRef(false);
  const authSequenceRef = useRef(0);

  function applySets(sets) {
    const safeSets = Array.isArray(sets) ? sets : [];
    const migrated = safeSets.map((set) => {
      const migratedSet = migrateSetWordsPOS(set);
      return {
        ...migratedSet,
        words: migratedSet.words.map(({ _requiresCloudNormalization, ...word }) => word)
      };
    });
    vocabularySetsRef.current = migrated;
    setVocabularySets(migrated);
    return migrated;
  }

  function applySettings(nextSettings) {
    const mergedSettings = { ...DEFAULT_SETTINGS, ...(nextSettings || {}) };
    settingsRef.current = mergedSettings;
    setSettings(mergedSettings);
  }

  function ensureStableWordIds(set) {
    return migrateSetWordsPOS({
      ...set,
      words: (set.words || []).map((word, index) => ({
        ...word,
        id: word.id || `custom-word-${set.id}-${index}`
      }))
    });
  }

  function syncNormalizedCloudWords(sourceSets, user) {
    if (!user) return;
    sourceSets.forEach((set) => {
      (set.words || []).forEach((word) => {
        if (!word._requiresCloudNormalization) return;
        const { _requiresCloudNormalization, ...normalizedWord } = normalizeVocabularyWord(word);
        queueCloudWrite((userId) => saveWordToCloud(userId, set.id, normalizedWord));
      });
    });
  }

  async function readLocalSets() {
    return parseStoredArray(await AsyncStorage.getItem(LOCAL_SETS_KEY));
  }

  async function cacheSets(sets, user = userRef.current) {
    const key = user ? `${CLOUD_CACHE_PREFIX}${user.uid}` : LOCAL_SETS_KEY;
    await AsyncStorage.setItem(key, JSON.stringify(sets));
    saveAllVocabularyNotes(sets);
  }

  async function cacheSettings(nextSettings, user = userRef.current) {
    const key = user ? `${CLOUD_SETTINGS_PREFIX}${user.uid}` : LOCAL_SETTINGS_KEY;
    await AsyncStorage.setItem(key, JSON.stringify(nextSettings));
  }

  function updateSyncFromNetwork(nextOnline) {
    setIsOnline(nextOnline);
    if (userRef.current && !nextOnline) {
      setSyncStatus('offline');
    } else if (userRef.current && nextOnline) {
      setSyncStatus('syncing');
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined' || !window.addEventListener) return undefined;
    const handleOnline = () => updateSyncFromNetwork(true);
    const handleOffline = () => updateSyncFromNetwork(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  async function migrateCurrentLocalData() {
    const user = userRef.current;
    if (!user) return;
    setSyncStatus(isBrowserOnline() ? 'syncing' : 'offline');
    try {
      await migrateLocalDataToCloud(user.uid);
      migrationPendingRef.current = false;
      setHasLocalDataToMigrate(false);
      const cloudSets = await loadVocabularySetsFromCloud(user.uid);
      const normalizedSets = applySets(cloudSets);
      syncNormalizedCloudWords(cloudSets, user);
      await cacheSets(normalizedSets, user);
      setSyncStatus(isBrowserOnline() ? 'synced' : 'offline');
    } catch (error) {
      console.warn('Migrate cloud data error', error);
      setSyncStatus(isBrowserOnline() ? 'error' : 'offline');
    }
  }

  function promptMigration() {
    Alert.alert(
      'Đồng bộ dữ liệu local?',
      'Bạn có muốn đồng bộ dữ liệu local trên máy này lên cloud không?',
      [
        { text: 'Để sau', style: 'cancel' },
        { text: 'Đồng bộ', onPress: migrateCurrentLocalData }
      ]
    );
  }

  function beginCloudListener(user) {
    cloudUnsubscribeRef.current = listenVocabularySetsFromCloud(
      user.uid,
      async (sets, metadata) => {
        if (migrationPendingRef.current && sets.length === 0) return;
        const normalizedSets = applySets(sets);
        syncNormalizedCloudWords(sets, user);
        await cacheSets(normalizedSets, user);
        if (!isBrowserOnline()) {
          setSyncStatus('offline');
        } else {
          setSyncStatus(metadata.hasPendingWrites ? 'syncing' : 'synced');
        }
      },
      (error) => {
        console.warn('Cloud listener error', error);
        setSyncStatus(isBrowserOnline() ? 'error' : 'offline');
      }
    );
    settingsUnsubscribeRef.current = listenSettingsFromCloud(
      user.uid,
      (cloudSettings) => {
        if (!cloudSettings) return;
        applySettings(cloudSettings);
        cacheSettings(cloudSettings, user).catch((error) => console.warn('Save settings cache error', error));
      },
      (error) => console.warn('Settings listener error', error)
    );
  }

  useEffect(() => {
    const unsubscribe = listenAuthState(async (user) => {
      const sequence = ++authSequenceRef.current;
      if (cloudUnsubscribeRef.current) {
        cloudUnsubscribeRef.current();
        cloudUnsubscribeRef.current = null;
      }
      if (settingsUnsubscribeRef.current) {
        settingsUnsubscribeRef.current();
        settingsUnsubscribeRef.current = null;
      }
      userRef.current = user;
      setCurrentUser(user);
      setAuthLoading(true);
      setLoading(true);
      migrationPendingRef.current = false;
      setHasLocalDataToMigrate(false);

      if (!user) {
        const [localSets, localSettings] = await Promise.all([
          readLocalSets(),
          AsyncStorage.getItem(LOCAL_SETTINGS_KEY)
        ]);
        if (sequence !== authSequenceRef.current) return;
        applySets(localSets);
        applySettings(parseStoredObject(localSettings));
        setSyncStatus('local');
        setAuthLoading(false);
        setLoading(false);
        return;
      }

      setSyncStatus(isBrowserOnline() ? 'syncing' : 'offline');
      saveUserProfileToCloud(user).catch((error) => console.warn('Save user profile error', error));

      try {
        const [cloudSets, localSets, cloudSettings] = await Promise.all([
          loadVocabularySetsFromCloud(user.uid),
          readLocalSets(),
          loadSettingsFromCloud(user.uid)
        ]);
        if (sequence !== authSequenceRef.current) return;

        if (cloudSets.length) {
          const normalizedSets = applySets(cloudSets);
          syncNormalizedCloudWords(cloudSets, user);
          await cacheSets(normalizedSets, user);
        } else if (localSets.length) {
          applySets([]);
          migrationPendingRef.current = true;
          setHasLocalDataToMigrate(true);
          promptMigration();
        } else {
          applySets([]);
          await cacheSets([], user);
        }

        if (cloudSettings) {
          applySettings(cloudSettings);
          await cacheSettings(cloudSettings, user);
        } else {
          const cachedSettings = await AsyncStorage.getItem(`${CLOUD_SETTINGS_PREFIX}${user.uid}`);
          applySettings(parseStoredObject(cachedSettings));
        }
        beginCloudListener(user);
        setSyncStatus(isBrowserOnline() ? 'synced' : 'offline');
      } catch (error) {
        console.warn('Load cloud data error', error);
        const [cachedSets, cachedSettings] = await Promise.all([
          AsyncStorage.getItem(`${CLOUD_CACHE_PREFIX}${user.uid}`),
          AsyncStorage.getItem(`${CLOUD_SETTINGS_PREFIX}${user.uid}`)
        ]);
        if (sequence !== authSequenceRef.current) return;
        applySets(parseStoredArray(cachedSets));
        applySettings(parseStoredObject(cachedSettings));
        beginCloudListener(user);
        setSyncStatus(isBrowserOnline() ? 'error' : 'offline');
      } finally {
        if (sequence === authSequenceRef.current) {
          setAuthLoading(false);
          setLoading(false);
        }
      }
    });

    return () => {
      unsubscribe();
      if (cloudUnsubscribeRef.current) cloudUnsubscribeRef.current();
      if (settingsUnsubscribeRef.current) settingsUnsubscribeRef.current();
    };
  }, []);

  async function writeCloud(operation) {
    const user = userRef.current;
    if (!user) return;
    setSyncStatus(isBrowserOnline() ? 'syncing' : 'offline');
    try {
      await operation(user.uid);
      setSyncStatus(isBrowserOnline() ? 'synced' : 'offline');
    } catch (error) {
      console.warn('Cloud save error', error);
      setSyncStatus(isBrowserOnline() ? 'error' : 'offline');
      throw error;
    }
  }

  function queueCloudWrite(operation) {
    writeCloud(operation).catch(() => {});
  }

  async function persistSets(updatedSets) {
    applySets(updatedSets);
    try {
      await cacheSets(updatedSets);
    } catch (error) {
      console.warn('Save cache error', error);
      throw error;
    }
  }

  function getSetById(setId) {
    return vocabularySetsRef.current.find((set) => set.id === setId);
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
    let updatedWord = null;
    let updatedSet = null;
    const updated = vocabularySetsRef.current.map((set) => {
      if (set.id !== setId) return set;
      updatedSet = {
        ...set,
        words: set.words.map((word) => {
          if (word.id !== wordId) return word;
          updatedWord = {
            ...word,
            ...patch,
            lastLearnedAt: patch.lastLearnedAt ?? word.lastLearnedAt
          };
          return updatedWord;
        })
      };
      return updatedSet;
    });
    persistSets(updated).catch((error) => console.warn('Save word cache error', error));
    if (updatedWord && updatedSet && userRef.current) {
      queueCloudWrite((userId) =>
        Promise.all([
          updateWordProgressInCloud(userId, setId, wordId, updatedWord),
          updateVocabularySetStatsInCloud(userId, updatedSet)
        ])
      );
    }
  }

  function saveWord(setId, wordId) {
    const set = getSetById(setId);
    if (!set) return;
    const word = set.words.find((item) => item.id === wordId);
    if (!word) return;
    updateWord(setId, wordId, { isSaved: !word.isSaved });
  }

  function skipWord(setId, wordId) {
    updateWord(setId, wordId, { isSkipped: true, lastLearnedAt: Date.now() });
  }

  function saveReviewHistory(historyItem) {
    if (userRef.current) {
      queueCloudWrite((userId) => saveReviewHistoryToCloud(userId, historyItem));
      return;
    }
    AsyncStorage.getItem(LOCAL_HISTORY_KEY)
      .then((raw) => {
        const history = parseStoredArray(raw);
        return AsyncStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify([...history, historyItem]));
      })
      .catch((error) => console.warn('Save history error', error));
  }

  function recordReview(historyItem) {
    const reviewedAt = historyItem.reviewedAt || Date.now();
    saveReviewHistory({
      ...historyItem,
      id: historyItem.id || `review-${reviewedAt}-${historyItem.wordId}-${Math.random().toString(36).slice(2)}`,
      reviewedAt
    });
  }

  function recordQuizAttempt(setId, wordId, success, advanceMemory = false) {
    const set = getSetById(setId);
    if (!set) return;
    const word = set.words.find((item) => item.id === wordId);
    if (!word) return;
    const reviewedAt = Date.now();
    const updates = {
      lastLearnedAt: reviewedAt,
      lastReviewedAt: reviewedAt,
      totalAttempts: (word.totalAttempts || 0) + 1,
      correctAttempts: (word.correctAttempts || 0) + (success ? 1 : 0),
      wrongAttempts: (word.wrongAttempts || 0) + (success ? 0 : 1)
    };
    if (advanceMemory) {
      const nextLevel = success ? Math.min((word.memoryLevel || 0) + 1, 6) : 1;
      updates.memoryLevel = nextLevel;
      updates.nextReviewAt = success ? getNextReviewAt(nextLevel) : reviewedAt + 10 * 60 * 1000;
      updates.isSkipped = false;
      updates.isSaved = true;
    }
    updateWord(setId, wordId, updates);
  }

  function markLearned(setId, wordId, success) {
    recordQuizAttempt(setId, wordId, success, true);
  }

  function setDownloaded(setId) {
    const updated = vocabularySetsRef.current.map((item) =>
      item.id === setId ? { ...item, isDownloaded: true } : item
    );
    persistSets(updated).catch((error) => console.warn('Save set cache error', error));
    const set = updated.find((item) => item.id === setId);
    if (set && userRef.current) {
      queueCloudWrite((userId) => saveVocabularySetToCloud(userId, set));
    }
  }

  async function createSet(setData) {
    const setToSave = ensureStableWordIds(setData);
    await persistSets([...vocabularySetsRef.current, setToSave]);
    const user = userRef.current;
    console.log('Current user:', user?.uid);
    if (user?.uid) {
      console.log('Saving set to Firestore:', user.uid, setToSave.id);
      try {
        await writeCloud((userId) => saveVocabularySetToCloud(userId, setToSave));
        console.log('Saved vocabulary set to Firestore successfully');
      } catch (error) {
        console.error('Failed to save vocabulary set to Firestore:', error);
        throw error;
      }
    }
    return setToSave;
  }

  function deleteSet(setId) {
    const updated = vocabularySetsRef.current.filter((set) => set.id !== setId);
    persistSets(updated).catch((error) => console.warn('Delete set cache error', error));
    if (userRef.current) {
      queueCloudWrite((userId) => deleteVocabularySetFromCloud(userId, setId));
    }
  }

  async function clearAllSets() {
    const existingSets = vocabularySetsRef.current;
    await persistSets([]);
    if (userRef.current) {
      queueCloudWrite((userId) =>
        Promise.all(existingSets.map((set) => deleteVocabularySetFromCloud(userId, set.id)))
      );
    }
  }

  function updateSettings(patch) {
    const updated = { ...settingsRef.current, ...patch };
    applySettings(updated);
    cacheSettings(updated).catch((error) => console.warn('Save settings cache error', error));
    if (userRef.current) {
      queueCloudWrite((userId) => saveSettingsToCloud(userId, updated));
    }
  }

  // ── CRUD: Set title ──────────────────────────────────────────

  function updateSetTitle(setId, newTitle) {
    const updated = vocabularySetsRef.current.map((set) =>
      set.id === setId ? { ...set, title: newTitle, name: newTitle } : set
    );
    persistSets(updated).catch((e) => console.warn('updateSetTitle cache error', e));
    if (userRef.current) {
      queueCloudWrite((userId) => updateVocabularySetInCloud(userId, setId, { name: newTitle, title: newTitle }));
    }
  }

  // ── CRUD: Add word ──────────────────────────────────────────

  function addWordToSet(setId, wordData) {
    return addWordsToSet(setId, [wordData])[0];
  }

  function makeNewWord(setId, wordData, index = 0) {
    const now = Date.now();
    return normalizeVocabularyWord({
      id: wordData.id || `custom-word-${setId}-${now}`,
      word: wordData.word || wordData.english || '',
      english: wordData.english || wordData.word || '',
      englishRaw: wordData.englishRaw,
      vietnameseMeaning: wordData.vietnameseMeaning || wordData.vietnamese || '',
      vietnamese: wordData.vietnamese || wordData.vietnameseMeaning || '',
      englishMeaning: wordData.vietnameseMeaning || wordData.vietnamese || '',
      meanings: wordData.meanings || splitVietnameseMeanings(wordData.vietnamese || wordData.vietnameseMeaning || ''),
      type: wordData.type || wordData.partOfSpeech || '',
      partOfSpeech: wordData.partOfSpeech || wordData.type || '',
      cefr: wordData.cefr || '',
      ukPhonetic: wordData.ukPhonetic || wordData.phonetic || '',
      usPhonetic: wordData.usPhonetic || wordData.phonetic || '',
      phonetic: wordData.phonetic || '',
      isLearned: false,
      isSkipped: false,
      isStarred: false,
      isSaved: false,
      memoryLevel: 0,
      totalAttempts: 0,
      correctAttempts: 0,
      wrongAttempts: 0,
      nextReviewAt: null,
      lastLearnedAt: null,
      lastReviewedAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  function addWordsToSet(setId, wordsData) {
    const now = Date.now();
    const newWords = wordsData.map((wordData, index) =>
      makeNewWord(setId, {
        ...wordData,
        id: wordData.id || `custom-word-${setId}-${now}-${index}`
      }, index)
    );
    let updatedSet = null;
    const updated = vocabularySetsRef.current.map((set) => {
      if (set.id !== setId) return set;
      updatedSet = { ...set, words: [...set.words, ...newWords], totalWords: set.words.length + newWords.length };
      return updatedSet;
    });
    persistSets(updated).catch((e) => console.warn('addWordsToSet cache error', e));
    if (userRef.current && updatedSet) {
      queueCloudWrite((userId) =>
        Promise.all([
          ...newWords.map((word) => saveWordToCloud(userId, setId, word)),
          updateVocabularySetStatsInCloud(userId, updatedSet)
        ])
      );
    }
    return newWords;
  }

  // ── CRUD: Edit word ──────────────────────────────────────────

  function editWordInSet(setId, wordId, patch) {
    const now = Date.now();
    const wordPatch = { ...patch, updatedAt: now };
    // Sync display fields
    if ('word' in patch || 'english' in patch) {
      wordPatch.word = patch.word || patch.english;
      wordPatch.english = patch.english || patch.word;
    }
    if ('vietnameseMeaning' in patch || 'vietnamese' in patch) {
      wordPatch.vietnameseMeaning = patch.vietnameseMeaning || patch.vietnamese;
      wordPatch.vietnamese = patch.vietnamese || patch.vietnameseMeaning;
      wordPatch.englishMeaning = patch.vietnameseMeaning || patch.vietnamese;
    }
    if ('type' in patch || 'partOfSpeech' in patch) {
      wordPatch.type = patch.type || patch.partOfSpeech;
      wordPatch.partOfSpeech = patch.partOfSpeech || patch.type;
    }
    if ('phonetic' in patch || 'ukPhonetic' in patch) {
      wordPatch.ukPhonetic = patch.ukPhonetic || patch.phonetic || '';
      wordPatch.usPhonetic = patch.usPhonetic || patch.phonetic || '';
      wordPatch.phonetic = patch.phonetic || patch.ukPhonetic || '';
    }
    updateWord(setId, wordId, wordPatch);
  }

  // ── CRUD: Delete word ─────────────────────────────────────────

  function deleteWordFromSet(setId, wordId) {
    let updatedSet = null;
    const updated = vocabularySetsRef.current.map((set) => {
      if (set.id !== setId) return set;
      updatedSet = { ...set, words: set.words.filter((w) => w.id !== wordId), totalWords: Math.max(0, set.words.length - 1) };
      return updatedSet;
    });
    persistSets(updated).catch((e) => console.warn('deleteWordFromSet cache error', e));
    if (userRef.current && updatedSet) {
      queueCloudWrite((userId) =>
        Promise.all([
          deleteWordFromCloud(userId, setId, wordId),
          updateVocabularySetStatsInCloud(userId, updatedSet)
        ])
      );
    }
  }

  // ── Toggle star ──────────────────────────────────────────────

  function toggleStarWord(setId, wordId) {
    const set = getSetById(setId);
    if (!set) return;
    const word = set.words.find((w) => w.id === wordId);
    if (!word) return;
    updateWord(setId, wordId, { isStarred: !word.isStarred });
  }

  const value = useMemo(
    () => ({
      vocabularySets,
      settings,
      loading,
      authLoading,
      currentUser,
      syncStatus,
      isOnline,
      hasLocalDataToMigrate,
      migrateLocalData: migrateCurrentLocalData,
      updateSettings,
      getSetById,
      getLearningSession,
      getSkippedWords,
      getRecentWords,
      recordReview,
      recordQuizAttempt,
      saveWord,
      skipWord,
      markLearned,
      setDownloaded,
      createSet,
      deleteSet,
      clearAllSets,
      updateWord,
      updateSetTitle,
      addWordToSet,
      addWordsToSet,
      editWordInSet,
      deleteWordFromSet,
      toggleStarWord
    }),
    [vocabularySets, settings, loading, authLoading, currentUser, syncStatus, isOnline, hasLocalDataToMigrate]
  );

  return <VocabularyContext.Provider value={value}>{children}</VocabularyContext.Provider>;
}

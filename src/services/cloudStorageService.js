import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase';
import { normalizeVocabularyWord, splitVietnameseMeanings } from '../utils/vocabularyUtils';

const LOCAL_SETS_KEY = '@4english:vocabularySets';
const LOCAL_SETTINGS_KEY = '@4english:settings';
const LOCAL_HISTORY_KEY = '@4english:reviewHistory';
const MIGRATION_KEY_PREFIX = '@4english:hasMigratedToCloud:';
const BATCH_SIZE = 450;

function withoutUndefined(object) {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));
}

function setsCollection(userId) {
  return collection(db, 'users', userId, 'vocabularySets');
}

function setDocument(userId, setId) {
  return doc(db, 'users', userId, 'vocabularySets', setId);
}

function wordsCollection(userId, setId) {
  return collection(db, 'users', userId, 'vocabularySets', setId, 'words');
}

function wordDocument(userId, setId, wordId) {
  return doc(db, 'users', userId, 'vocabularySets', setId, 'words', wordId);
}

function getSetCounts(set) {
  const words = set.words || [];
  return {
    totalWords: words.length,
    learnedCount: words.filter((word) => word.isLearned === true || ((word.memoryLevel || 0) > 0 && !word.isSkipped)).length,
    skippedCount: words.filter((word) => word.isSkipped === true).length
  };
}

function toCloudSet(set) {
  const name = set.name || set.title || 'Bộ từ chưa đặt tên';
  const now = Date.now();
  return {
    id: set.id,
    name,
    source: set.source || 'Tự tạo',
    createdAt: set.createdAt || now,
    updatedAt: now,
    ...getSetCounts(set)
  };
}

function toCloudWord(word) {
  const normalized = normalizeVocabularyWord(word);
  const english = normalized.english || '';
  const vietnamese = normalized.vietnamese || '';
  const memoryLevel = normalized.memoryLevel ?? 0;
  const now = Date.now();
  return {
    id: normalized.id,
    english,
    englishRaw: normalized.englishRaw || english,
    vietnamese,
    meanings: normalized.meanings || splitVietnameseMeanings(vietnamese),
    phonetic: normalized.phonetic || normalized.ukPhonetic || normalized.usPhonetic || '',
    phoneticUK: normalized.phoneticUK || normalized.ukPhonetic || '',
    phoneticUS: normalized.phoneticUS || normalized.usPhonetic || '',
    partOfSpeech: normalized.partOfSpeech || normalized.type || '',
    level: normalized.level || normalized.cefr || '',
    isLearned: normalized.isLearned === true,
    isSkipped: normalized.isSkipped === true,
    isStarred: normalized.isStarred === true,
    memoryLevel,
    totalAttempts: normalized.totalAttempts || 0,
    correctAttempts: normalized.correctAttempts || 0,
    wrongAttempts: normalized.wrongAttempts || 0,
    lastReviewedAt: normalized.lastReviewedAt || normalized.lastLearnedAt || null,
    nextReviewAt: normalized.nextReviewAt || null,
    createdAt: normalized.createdAt || now,
    updatedAt: now
  };
}

function toCloudWordUpdates(updates) {
  const fields = { updatedAt: Date.now() };
  [
    'isLearned',
    'isSkipped',
    'isStarred',
    'memoryLevel',
    'totalAttempts',
    'correctAttempts',
    'wrongAttempts',
    'lastReviewedAt',
    'nextReviewAt'
  ].forEach((key) => {
    if (key in updates) fields[key] = updates[key];
  });
  if ('word' in updates || 'english' in updates) {
    const normalized = normalizeVocabularyWord(updates);
    fields.english = normalized.english;
    fields.englishRaw = normalized.englishRaw;
    fields.partOfSpeech = normalized.partOfSpeech;
  }
  if ('vietnameseMeaning' in updates || 'vietnamese' in updates) {
    fields.vietnamese = updates.vietnamese || updates.vietnameseMeaning || '';
    fields.meanings = splitVietnameseMeanings(fields.vietnamese);
  }
  if ('ukPhonetic' in updates || 'usPhonetic' in updates || 'phonetic' in updates) {
    fields.phonetic = updates.phonetic || updates.ukPhonetic || updates.usPhonetic || '';
  }
  if ('type' in updates || 'partOfSpeech' in updates) {
    fields.partOfSpeech = updates.partOfSpeech || updates.type || '';
  }
  if ('cefr' in updates || 'level' in updates) {
    fields.level = updates.level || updates.cefr || '';
  }
  if ('lastLearnedAt' in updates || 'lastReviewedAt' in updates) {
    fields.lastReviewedAt = updates.lastReviewedAt || updates.lastLearnedAt || null;
  }
  if ('memoryLevel' in updates || 'isSkipped' in updates) {
    fields.isLearned = (updates.memoryLevel || 0) > 0 && !updates.isSkipped;
  }
  return withoutUndefined(fields);
}

function fromCloudWord(snapshot) {
  const data = snapshot.data();
  const sourceWord = {
    ...data,
    id: data.id || snapshot.id,
    word: data.word || data.english || '',
    englishMeaning: data.englishMeaning || data.vietnamese || '',
    vietnameseMeaning: data.vietnameseMeaning || data.vietnamese || '',
    ukPhonetic: data.ukPhonetic || data.phonetic || '',
    usPhonetic: data.usPhonetic || data.phonetic || '',
    type: data.type || data.partOfSpeech || '',
    cefr: data.cefr || data.level || '',
    memoryLevel: data.memoryLevel || 0,
    isSkipped: data.isSkipped === true,
    isStarred: data.isStarred === true,
    nextReviewAt: data.nextReviewAt || null,
    lastLearnedAt: data.lastLearnedAt || data.lastReviewedAt || null
  };
  const normalized = normalizeVocabularyWord(sourceWord);
  return {
    ...normalized,
    _requiresCloudNormalization:
      normalized.english !== (data.english || data.word || '') ||
      normalized.englishRaw !== data.englishRaw ||
      normalized.partOfSpeech !== (data.partOfSpeech || data.type || '') ||
      !Array.isArray(data.meanings)
  };
}

async function loadWordsForSet(userId, setSnapshot) {
  const data = setSnapshot.data();
  const wordSnapshots = await getDocs(wordsCollection(userId, setSnapshot.id));
  return {
    ...data,
    id: data.id || setSnapshot.id,
    name: data.name || data.title || 'Bộ từ chưa đặt tên',
    title: data.title || data.name || 'Bộ từ chưa đặt tên',
    source: data.source || 'Tự tạo',
    category: data.category || 'Tự tạo',
    words: wordSnapshots.docs.map(fromCloudWord)
  };
}

async function commitOperations(operations) {
  for (let index = 0; index < operations.length; index += BATCH_SIZE) {
    const batch = writeBatch(db);
    operations.slice(index, index + BATCH_SIZE).forEach((operation) => operation(batch));
    await batch.commit();
  }
}

export async function saveUserProfileToCloud(user) {
  const userRef = doc(db, 'users', user.uid);
  const existingUser = await getDoc(userRef);
  await setDoc(
    userRef,
    withoutUndefined({
      email: user.email || '',
      displayName: user.displayName || '',
      updatedAt: serverTimestamp(),
      createdAt: existingUser.exists() ? undefined : serverTimestamp()
    }),
    { merge: true }
  );
}

export async function saveVocabularySetToCloud(userId, set) {
  if (!userId) throw new Error('Missing userId');
  if (!set?.id) throw new Error('Missing set.id');

  const words = set.words || [];
  const setRef = setDocument(userId, set.id);
  console.log('Saving set to Firestore:', userId, set.id);
  await setDoc(setRef, toCloudSet(set), { merge: true });

  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    const stableWordId = word.id || `custom-word-${set.id}-${index}`;
    if (!stableWordId) {
      console.error('Word missing id:', word);
      continue;
    }
    await setDoc(
      wordDocument(userId, set.id, stableWordId),
      toCloudWord({ ...word, id: stableWordId }),
      { merge: true }
    );
  }

  console.log('Saved vocabulary set to Firestore:', set.id, set.name || set.title, words.length);
}

export async function loadVocabularySetsFromCloud(userId) {
  const snapshots = await getDocs(setsCollection(userId));
  return Promise.all(snapshots.docs.map((setSnapshot) => loadWordsForSet(userId, setSnapshot)));
}

export function listenVocabularySetsFromCloud(userId, callback, onError) {
  return onSnapshot(
    setsCollection(userId),
    async (snapshots) => {
      try {
        const sets = await Promise.all(
          snapshots.docs.map((setSnapshot) => loadWordsForSet(userId, setSnapshot))
        );
        callback(sets, snapshots.metadata);
      } catch (error) {
        if (onError) onError(error);
      }
    },
    onError
  );
}

export async function deleteVocabularySetFromCloud(userId, setId) {
  const wordSnapshots = await getDocs(wordsCollection(userId, setId));
  const operations = [
    ...wordSnapshots.docs.map((wordSnapshot) => (batch) => batch.delete(wordSnapshot.ref)),
    (batch) => batch.delete(setDocument(userId, setId))
  ];
  await commitOperations(operations);
}

export async function saveWordToCloud(userId, setId, word) {
  if (!word?.id) throw new Error('Missing word.id');
  const batch = writeBatch(db);
  batch.set(wordDocument(userId, setId, word.id), toCloudWord(word), { merge: true });
  batch.set(setDocument(userId, setId), { updatedAt: serverTimestamp() }, { merge: true });
  await batch.commit();
}

export async function updateWordProgressInCloud(userId, setId, wordId, updates) {
  const fields = toCloudWordUpdates(updates);
  await setDoc(wordDocument(userId, setId, wordId), fields, { merge: true });
  await updateDoc(setDocument(userId, setId), { updatedAt: serverTimestamp() });
}

export async function updateVocabularySetStatsInCloud(userId, set) {
  await setDoc(
    setDocument(userId, set.id),
    { ...getSetCounts(set), updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function updateVocabularySetInCloud(userId, setId, updates) {
  const fields = { updatedAt: serverTimestamp() };
  if ('name' in updates) fields.name = updates.name;
  if ('title' in updates) fields.name = updates.title;
  if ('source' in updates) fields.source = updates.source;
  if ('category' in updates) fields.category = updates.category;
  await updateDoc(setDocument(userId, setId), fields);
}

export async function deleteWordFromCloud(userId, setId, wordId) {
  await deleteDoc(wordDocument(userId, setId, wordId));
  await updateDoc(setDocument(userId, setId), { updatedAt: serverTimestamp() });
}

export async function saveReviewHistoryToCloud(userId, historyItem) {
  const historyId = historyItem.id || `review-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await setDoc(doc(db, 'users', userId, 'reviewHistory', historyId), {
    ...historyItem,
    id: historyId,
    reviewedAt: historyItem.reviewedAt || serverTimestamp()
  });
}

export async function saveSettingsToCloud(userId, settings) {
  await setDoc(
    doc(db, 'users', userId, 'settings', 'main'),
    { ...settings, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function loadSettingsFromCloud(userId) {
  const snapshot = await getDoc(doc(db, 'users', userId, 'settings', 'main'));
  return snapshot.exists() ? snapshot.data() : null;
}

export function listenSettingsFromCloud(userId, callback, onError) {
  return onSnapshot(
    doc(db, 'users', userId, 'settings', 'main'),
    (snapshot) => callback(snapshot.exists() ? snapshot.data() : null, snapshot.metadata),
    onError
  );
}

export async function migrateLocalDataToCloud(userId) {
  const [rawSets, rawSettings, rawHistory] = await Promise.all([
    AsyncStorage.getItem(LOCAL_SETS_KEY),
    AsyncStorage.getItem(LOCAL_SETTINGS_KEY),
    AsyncStorage.getItem(LOCAL_HISTORY_KEY)
  ]);
  const sets = rawSets ? JSON.parse(rawSets) : [];
  const settings = rawSettings ? JSON.parse(rawSettings) : null;
  const history = rawHistory ? JSON.parse(rawHistory) : [];
  const operations = [];

  (Array.isArray(sets) ? sets : []).forEach((set) => {
    operations.push((batch) => batch.set(setDocument(userId, set.id), toCloudSet(set), { merge: true }));
    (set.words || []).forEach((word, index) => {
      const stableWordId = word.id || `custom-word-${set.id}-${index}`;
      operations.push((batch) =>
        batch.set(
          wordDocument(userId, set.id, stableWordId),
          toCloudWord({ ...word, id: stableWordId }),
          { merge: true }
        )
      );
    });
  });

  if (settings) {
    operations.push((batch) =>
      batch.set(doc(db, 'users', userId, 'settings', 'main'), {
        ...settings,
        updatedAt: serverTimestamp()
      }, { merge: true })
    );
  }

  (Array.isArray(history) ? history : []).forEach((item) => {
    const id = item.id || `review-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    operations.push((batch) =>
      batch.set(doc(db, 'users', userId, 'reviewHistory', id), {
        ...item,
        id,
        reviewedAt: item.reviewedAt || serverTimestamp()
      }, { merge: true })
    );
  });

  if (operations.length) {
    await commitOperations(operations);
  }
  await AsyncStorage.setItem(`${MIGRATION_KEY_PREFIX}${userId}`, 'true');
  return Array.isArray(sets) ? sets : [];
}

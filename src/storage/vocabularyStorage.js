import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@4english:vocabularySets';

export async function loadVocabularySets() {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (error) {
    console.warn('Failed to parse vocabulary storage', error);
    return null;
  }
}

export async function saveVocabularySets(sets) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(sets));
}

export async function clearVocabularyStorage() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

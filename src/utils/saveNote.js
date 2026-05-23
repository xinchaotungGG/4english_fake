const NOTE_SERVER_URL = 'http://localhost:3001';

/**
 * Save a single vocabulary set as a .md note file.
 * Silently fails if the note server is not running.
 */
export async function saveVocabularySetNote(set) {
  try {
    const response = await fetch(`${NOTE_SERVER_URL}/api/vocabulary-sets/save-note`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ set }),
    });
    const result = await response.json();
    if (!result.success) {
      console.warn('[saveNote] Warning:', result.message);
    }
    return result;
  } catch (error) {
    // Note server might not be running — silently ignore
    return { success: false, message: 'Note server unavailable' };
  }
}

/**
 * Save all vocabulary sets as .md note files in one request.
 * Called every time vocabulary data is persisted to storage.
 */
export async function saveAllVocabularyNotes(sets) {
  try {
    const response = await fetch(`${NOTE_SERVER_URL}/api/vocabulary-sets/save-all-notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sets }),
    });
    const result = await response.json();
    if (!result.success) {
      console.warn('[saveNote] Warning:', result.message);
    }
    return result;
  } catch (error) {
    // Note server might not be running — silently ignore
    return { success: false, message: 'Note server unavailable' };
  }
}

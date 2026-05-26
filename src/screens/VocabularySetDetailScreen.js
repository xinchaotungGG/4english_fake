import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useVocabulary } from '../context/VocabularyContext';
import SearchBar from '../components/SearchBar';
import PrimaryButton from '../components/PrimaryButton';
import { speakWord } from '../utils/speech';
import { getSetStats } from '../utils/setStats';
import { parseEnglishWithPartOfSpeech, parseVocabularyEntries, splitVietnameseMeanings } from '../utils/vocabularyUtils';

// ── Helpers ────────────────────────────────────────────────────

const FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'unlearned', label: 'Chưa học' },
  { key: 'skipped', label: 'Đã bỏ qua' },
  { key: 'starred', label: 'Đánh dấu sao' },
  { key: 'due', label: 'Đến hạn ôn' },
];

function confirmDialog(message) {
  if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
    return window.confirm(message);
  }
  return null;
}

// ── Main Screen ────────────────────────────────────────────────

export default function VocabularySetDetailScreen({ navigation, route }) {
  const { setId } = route.params || {};
  const {
    getSetById,
    updateSetTitle,
    addWordToSet,
    addWordsToSet,
    editWordInSet,
    deleteWordFromSet,
    toggleStarWord,
    saveWord,
  } = useVocabulary();

  const set = getSetById(setId);

  // ── Local state ──────────────────────────────────────────────
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  // Title editing
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');

  // Add word form
  const [showAddForm, setShowAddForm] = useState(false);
  const [addEnglish, setAddEnglish] = useState('');
  const [addVietnamese, setAddVietnamese] = useState('');
  const [addPOS, setAddPOS] = useState('');
  const [addPhonetic, setAddPhonetic] = useState('');
  const [bulkInput, setBulkInput] = useState('');
  const [bulkTermSeparator, setBulkTermSeparator] = useState('colon');
  const [bulkItemSeparator, setBulkItemSeparator] = useState('newline');

  // Edit word form
  const [editingWordId, setEditingWordId] = useState(null);
  const [editEnglish, setEditEnglish] = useState('');
  const [editVietnamese, setEditVietnamese] = useState('');
  const [editPOS, setEditPOS] = useState('');
  const [editPhonetic, setEditPhonetic] = useState('');

  // ── Derived data ─────────────────────────────────────────────
  const stats = useMemo(() => (set ? getSetStats(set) : null), [set]);
  const parsedBulkWords = useMemo(
    () => parseVocabularyEntries(bulkInput, bulkTermSeparator, bulkItemSeparator),
    [bulkInput, bulkTermSeparator, bulkItemSeparator]
  );

  const starredCount = useMemo(
    () => (set ? set.words.filter((w) => w.isStarred).length : 0),
    [set]
  );

  const filteredWords = useMemo(() => {
    if (!set) return [];
    let words = set.words;
    const now = Date.now();

    switch (activeFilter) {
      case 'unlearned':
        words = words.filter((w) => (w.memoryLevel || 0) === 0 && !w.isSkipped);
        break;
      case 'skipped':
        words = words.filter((w) => w.isSkipped);
        break;
      case 'starred':
        words = words.filter((w) => w.isStarred);
        break;
      case 'due':
        words = words.filter((w) => w.nextReviewAt && w.nextReviewAt <= now);
        break;
      default:
        break;
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      words = words.filter(
        (w) =>
          (w.word || '').toLowerCase().includes(q) ||
          (w.vietnameseMeaning || '').toLowerCase().includes(q)
      );
    }

    return words;
  }, [set, activeFilter, search]);

  // ── Handlers ─────────────────────────────────────────────────

  function startEditTitle() {
    setTitleDraft(set.title || '');
    setEditingTitle(true);
  }

  function saveTitle() {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== set.title) {
      updateSetTitle(setId, trimmed);
    }
    setEditingTitle(false);
  }

  function resetAddForm() {
    setAddEnglish('');
    setAddVietnamese('');
    setAddPOS('');
    setAddPhonetic('');
    setBulkInput('');
    setShowAddForm(false);
  }

  function handleAddWord() {
    if (!addEnglish.trim() || !addVietnamese.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập từ tiếng Anh và nghĩa tiếng Việt.');
      return;
    }
    const { english, englishRaw, partOfSpeech: parsedPOS } = parseEnglishWithPartOfSpeech(addEnglish.trim());
    const finalPOS = parsedPOS || addPOS.trim();
    addWordToSet(setId, {
      word: english,
      english,
      englishRaw: parsedPOS ? englishRaw : (finalPOS ? `${english} (${finalPOS})` : english),
      vietnameseMeaning: addVietnamese.trim(),
      vietnamese: addVietnamese.trim(),
      meanings: splitVietnameseMeanings(addVietnamese.trim()),
      type: finalPOS,
      partOfSpeech: finalPOS,
      phonetic: addPhonetic.trim(),
    });
    resetAddForm();
  }

  function handleAddBulkWords() {
    if (!parsedBulkWords.length) {
      Alert.alert('Thieu du lieu', 'Nhap it nhat mot cap tu va nghia hop le.');
      return;
    }
    addWordsToSet(
      setId,
      parsedBulkWords.map((word) => ({
        word: word.english,
        english: word.english,
        englishRaw: word.englishRaw,
        vietnamese: word.vietnamese,
        vietnameseMeaning: word.vietnamese,
        meanings: word.meanings,
        type: word.partOfSpeech,
        partOfSpeech: word.partOfSpeech
      }))
    );
    resetAddForm();
  }

  function startEditWord(word) {
    setEditingWordId(word.id);
    setEditEnglish(word.word || word.english || '');
    setEditVietnamese(word.vietnameseMeaning || word.vietnamese || '');
    setEditPOS(word.type || word.partOfSpeech || '');
    setEditPhonetic(word.phonetic || word.ukPhonetic || '');
  }

  function cancelEditWord() {
    setEditingWordId(null);
  }

  function handleSaveEdit() {
    if (!editEnglish.trim() || !editVietnamese.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập từ tiếng Anh và nghĩa tiếng Việt.');
      return;
    }
    const { english, englishRaw, partOfSpeech: parsedPOS } = parseEnglishWithPartOfSpeech(editEnglish.trim());
    const finalPOS = parsedPOS || editPOS.trim();
    editWordInSet(setId, editingWordId, {
      word: english,
      english,
      englishRaw: parsedPOS ? englishRaw : (finalPOS ? `${english} (${finalPOS})` : english),
      vietnameseMeaning: editVietnamese.trim(),
      vietnamese: editVietnamese.trim(),
      meanings: splitVietnameseMeanings(editVietnamese.trim()),
      type: finalPOS,
      partOfSpeech: finalPOS,
      phonetic: editPhonetic.trim(),
    });
    setEditingWordId(null);
  }

  function handleDeleteWord(wordId, wordText) {
    const result = confirmDialog(`Xóa từ "${wordText}"?`);
    if (result === true) {
      deleteWordFromSet(setId, wordId);
      return;
    }
    if (result === null) {
      Alert.alert('Xác nhận xóa', `Bạn có chắc muốn xóa từ "${wordText}"?`, [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Xóa', style: 'destructive', onPress: () => deleteWordFromSet(setId, wordId) },
      ]);
    }
  }

  function handleLearnNow() {
    navigation.navigate('LearningMode', { setIds: [set.id] });
  }

  function handleLearnStarred() {
    const starredWords = set.words.filter((w) => w.isStarred);
    if (starredWords.length === 0) {
      Alert.alert('Không có từ nào', 'Bạn chưa đánh dấu sao từ nào trong bộ này.');
      return;
    }
    navigation.navigate('LearningMode', {
      setIds: [set.id],
      wordIds: starredWords.map((w) => w.id),
    });
  }

  // ── Not found ────────────────────────────────────────────────
  if (!set) {
    return (
      <View style={styles.page}>
        <View style={styles.content}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={22} color="#3478F6" />
          </TouchableOpacity>
          <Text style={styles.emptyText}>Bộ từ không tồn tại</Text>
        </View>
      </View>
    );
  }

  // ── Render ───────────────────────────────────────────────────
  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* ─── Header ─────────────────────────────────────── */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={22} color="#3478F6" />
          </TouchableOpacity>

          {editingTitle ? (
            <View style={styles.titleEditRow}>
              <TextInput
                style={styles.titleInput}
                value={titleDraft}
                onChangeText={setTitleDraft}
                autoFocus
                onSubmitEditing={saveTitle}
                returnKeyType="done"
              />
              <TouchableOpacity onPress={saveTitle} style={styles.titleSaveBtn}>
                <MaterialIcons name="check" size={20} color="#3478F6" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setEditingTitle(false)} style={styles.titleCancelBtn}>
                <MaterialIcons name="close" size={20} color="#999" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.titleRow}>
              <Text style={styles.title} numberOfLines={2}>{set.title}</Text>
              <TouchableOpacity onPress={startEditTitle} style={styles.editTitleBtn}>
                <MaterialIcons name="edit" size={18} color="#3478F6" />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.wordCountBadge}>
            <Text style={styles.wordCountText}>{set.words.length}</Text>
          </View>
        </View>

        {/* ─── Stats Card ─────────────────────────────────── */}
        {stats && (
          <View style={styles.statsCard}>
            <View style={styles.statsRow}>
              <StatItem label="Tổng" value={stats.totalWords} color="#3478F6" />
              <StatItem label="Đã học" value={stats.learnedCount} color="#34C759" />
              <StatItem label="Chưa học" value={stats.unlearnedCount} color="#8E8E93" />
              <StatItem label="Bỏ qua" value={stats.skippedCount} color="#FF9500" />
              <StatItem label="⭐" value={starredCount} color="#FFD60A" />
            </View>
          </View>
        )}

        {/* ─── Filter Chips ───────────────────────────────── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContainer}
        >
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, activeFilter === f.key && styles.filterChipActive]}
              onPress={() => setActiveFilter(f.key)}
            >
              <Text style={[styles.filterChipText, activeFilter === f.key && styles.filterChipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ─── Search ─────────────────────────────────────── */}
        <SearchBar value={search} onChangeText={setSearch} placeholder="Tìm kiếm từ vựng..." />

        {/* ─── Add Word Button / Form ─────────────────────── */}
        {!showAddForm ? (
          <TouchableOpacity style={styles.addWordBtn} onPress={() => setShowAddForm(true)}>
            <MaterialIcons name="add-circle-outline" size={22} color="#3478F6" />
            <Text style={styles.addWordBtnText}>Thêm từ mới</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Thêm nhiều từ</Text>
            <TextInput
              style={[styles.formInput, styles.bulkInput]}
              placeholder={'water (n/v): nước, tưới nước\nface mask (n): khẩu trang, mặt nạ'}
              placeholderTextColor="#aaa"
              multiline
              value={bulkInput}
              onChangeText={setBulkInput}
            />
            <Text style={styles.formLabel}>Giữa thuật ngữ và định nghĩa</Text>
            <View style={styles.optionRow}>
              {['tab', 'comma', 'colon'].map((option) => (
                <TouchableOpacity key={option} style={styles.option} onPress={() => setBulkTermSeparator(option)}>
                  <View style={[styles.radio, bulkTermSeparator === option && styles.radioSelected]} />
                  <Text style={styles.optionText}>
                    {option === 'tab' ? 'Tab' : option === 'comma' ? 'Phẩy' : 'Dấu hai chấm'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.formLabel}>Giữa các thẻ</Text>
            <View style={styles.optionRow}>
              {['newline', 'semicolon'].map((option) => (
                <TouchableOpacity key={option} style={styles.option} onPress={() => setBulkItemSeparator(option)}>
                  <View style={[styles.radio, bulkItemSeparator === option && styles.radioSelected]} />
                  <Text style={styles.optionText}>{option === 'newline' ? 'Dòng mới' : 'Chấm phẩy'}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.previewBox}>
              {parsedBulkWords.length ? parsedBulkWords.slice(0, 5).map((word, index) => (
                <Text key={`${word.english}-${index}`} style={styles.previewText}>
                  {word.englishRaw}: {word.vietnamese}
                </Text>
              )) : <Text style={styles.previewEmpty}>Nhập dữ liệu để xem trước</Text>}
              {parsedBulkWords.length > 5 ? (
                <Text style={styles.previewMore}>... và {parsedBulkWords.length - 5} từ khác</Text>
              ) : null}
            </View>
            <TouchableOpacity style={styles.bulkSaveBtn} onPress={handleAddBulkWords}>
              <Text style={styles.formSaveText}>Thêm vào bộ từ</Text>
            </TouchableOpacity>
            <Text style={styles.singleWordTitle}>Hoặc thêm một từ</Text>
            <Text style={styles.formTitle}>Thêm từ mới</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Từ tiếng Anh (vd: Engine (n))"
              placeholderTextColor="#aaa"
              value={addEnglish}
              onChangeText={setAddEnglish}
            />
            <TextInput
              style={styles.formInput}
              placeholder="Nghĩa tiếng Việt"
              placeholderTextColor="#aaa"
              value={addVietnamese}
              onChangeText={setAddVietnamese}
            />
            <TextInput
              style={styles.formInput}
              placeholder="Loại từ (n, v, adj...)"
              placeholderTextColor="#aaa"
              value={addPOS}
              onChangeText={setAddPOS}
            />
            <TextInput
              style={styles.formInput}
              placeholder="Phiên âm (phonetic)"
              placeholderTextColor="#aaa"
              value={addPhonetic}
              onChangeText={setAddPhonetic}
            />
            <View style={styles.formActions}>
              <TouchableOpacity style={styles.formCancelBtn} onPress={resetAddForm}>
                <Text style={styles.formCancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.formSaveBtn} onPress={handleAddWord}>
                <MaterialIcons name="check" size={18} color="#fff" />
                <Text style={styles.formSaveText}>Lưu</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ─── Word List ──────────────────────────────────── */}
        <Text style={styles.resultCount}>
          {filteredWords.length} từ
          {activeFilter !== 'all' ? ` (${FILTERS.find((f) => f.key === activeFilter)?.label})` : ''}
        </Text>

        {filteredWords.map((word) => {
          const isEditing = editingWordId === word.id;
          const pos = word.type || word.partOfSpeech || '';

          if (isEditing) {
            return (
              <View key={word.id} style={styles.formCard}>
                <Text style={styles.formTitle}>Chỉnh sửa từ</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Từ tiếng Anh"
                  placeholderTextColor="#aaa"
                  value={editEnglish}
                  onChangeText={setEditEnglish}
                  autoFocus
                />
                <TextInput
                  style={styles.formInput}
                  placeholder="Nghĩa tiếng Việt"
                  placeholderTextColor="#aaa"
                  value={editVietnamese}
                  onChangeText={setEditVietnamese}
                />
                <TextInput
                  style={styles.formInput}
                  placeholder="Loại từ (n, v, adj...)"
                  placeholderTextColor="#aaa"
                  value={editPOS}
                  onChangeText={setEditPOS}
                />
                <TextInput
                  style={styles.formInput}
                  placeholder="Phiên âm (phonetic)"
                  placeholderTextColor="#aaa"
                  value={editPhonetic}
                  onChangeText={setEditPhonetic}
                />
                <View style={styles.formActions}>
                  <TouchableOpacity style={styles.formCancelBtn} onPress={cancelEditWord}>
                    <Text style={styles.formCancelText}>Hủy</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.formSaveBtn} onPress={handleSaveEdit}>
                    <MaterialIcons name="check" size={18} color="#fff" />
                    <Text style={styles.formSaveText}>Lưu</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }

          return (
            <View key={word.id} style={styles.wordCard}>
              <View style={styles.wordTopRow}>
                <View style={styles.wordMainInfo}>
                  <Text style={styles.wordEnglish}>{word.word}</Text>
                  {pos ? (
                    <View style={styles.posBadge}>
                      <Text style={styles.posText}>{pos}</Text>
                    </View>
                  ) : null}
                  {(word.memoryLevel || 0) > 0 && (
                    <View style={styles.memoryBadge}>
                      <Text style={styles.memoryBadgeText}>Lv{word.memoryLevel}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.wordActions}>
                  <TouchableOpacity onPress={() => speakWord(word)} style={styles.iconBtn}>
                    <MaterialIcons name="volume-up" size={20} color="#3478F6" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => toggleStarWord(setId, word.id)} style={styles.iconBtn}>
                    <MaterialIcons
                      name={word.isStarred ? 'star' : 'star-border'}
                      size={20}
                      color={word.isStarred ? '#FFD60A' : '#C7C7CC'}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => startEditWord(word)} style={styles.iconBtn}>
                    <MaterialIcons name="edit" size={18} color="#8E8E93" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDeleteWord(word.id, word.word)}
                    style={styles.iconBtn}
                  >
                    <MaterialIcons name="delete-outline" size={18} color="#FF3B30" />
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.wordVietnamese}>{word.vietnameseMeaning}</Text>
            </View>
          );
        })}

        {filteredWords.length === 0 && (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="search-off" size={48} color="#C7C7CC" />
            <Text style={styles.emptyText}>Không tìm thấy từ nào</Text>
          </View>
        )}

        {/* ─── Bottom Actions ─────────────────────────────── */}
        <View style={styles.bottomActions}>
          <PrimaryButton title="Học ngay" onPress={handleLearnNow} style={styles.learnBtn} />
          <PrimaryButton
            title="Học từ đánh dấu sao"
            onPress={handleLearnStarred}
            color="#FFD60A"
            textColor="#141414"
            style={styles.learnBtn}
          />
        </View>
      </ScrollView>
    </View>
  );
}

// ── Stat Item sub-component ────────────────────────────────────

function StatItem({ label, value, color }) {
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },

  // Header
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    marginRight: 12,
    padding: 8,
    backgroundColor: '#E8F0FF',
    borderRadius: 14,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#141414',
    flexShrink: 1,
  },
  editTitleBtn: {
    marginLeft: 8,
    padding: 4,
  },
  titleEditRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: '#141414',
    borderBottomWidth: 2,
    borderBottomColor: '#3478F6',
    paddingVertical: 4,
  },
  titleSaveBtn: {
    marginLeft: 8,
    padding: 6,
    backgroundColor: '#E8F0FF',
    borderRadius: 10,
  },
  titleCancelBtn: {
    marginLeft: 4,
    padding: 6,
  },
  wordCountBadge: {
    backgroundColor: '#3478F6',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginLeft: 10,
  },
  wordCountText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },

  // Stats Card
  statsCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 4,
    fontWeight: '600',
  },

  // Filter Chips
  filterScroll: {
    marginBottom: 8,
  },
  filterContainer: {
    gap: 8,
    paddingVertical: 4,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  filterChipActive: {
    backgroundColor: '#3478F6',
    borderColor: '#3478F6',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
  },
  filterChipTextActive: {
    color: '#fff',
  },

  // Add word button
  addWordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F0FF',
    borderRadius: 22,
    paddingVertical: 12,
    marginBottom: 14,
  },
  addWordBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3478F6',
    marginLeft: 8,
  },

  // Form (Add / Edit)
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#141414',
    marginBottom: 12,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#636366',
    marginBottom: 6,
  },
  formInput: {
    backgroundColor: '#F2F4F8',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#141414',
    marginBottom: 10,
  },
  bulkInput: {
    minHeight: 112,
    textAlignVertical: 'top',
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
    gap: 14,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radio: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#A0A0A5',
    marginRight: 7,
  },
  radioSelected: {
    borderColor: '#3478F6',
    backgroundColor: '#3478F6',
  },
  optionText: {
    fontSize: 13,
    color: '#3A3A3C',
  },
  previewBox: {
    backgroundColor: '#F2F7FF',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  previewText: {
    color: '#141414',
    fontSize: 13,
    marginBottom: 5,
  },
  previewEmpty: {
    color: '#8E8E93',
    fontSize: 13,
  },
  previewMore: {
    color: '#3478F6',
    fontSize: 12,
    marginTop: 4,
  },
  bulkSaveBtn: {
    backgroundColor: '#3478F6',
    alignItems: 'center',
    borderRadius: 14,
    paddingVertical: 12,
    marginBottom: 18,
  },
  singleWordTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#636366',
    marginBottom: 10,
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
    gap: 10,
  },
  formCancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#F2F4F8',
  },
  formCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
  },
  formSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#3478F6',
    gap: 6,
  },
  formSaveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },

  // Result count
  resultCount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 10,
  },

  // Word Card
  wordCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  wordTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wordMainInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  wordEnglish: {
    fontSize: 17,
    fontWeight: '700',
    color: '#141414',
  },
  posBadge: {
    backgroundColor: '#E8F0FF',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  posText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3478F6',
  },
  memoryBadge: {
    backgroundColor: '#E8FAE8',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  memoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#34C759',
  },
  wordActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  iconBtn: {
    padding: 6,
  },
  wordVietnamese: {
    fontSize: 15,
    color: '#636366',
    marginTop: 6,
    fontWeight: '500',
  },

  // Empty
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 15,
    color: '#8E8E93',
    marginTop: 10,
    fontWeight: '600',
  },

  // Bottom Actions
  bottomActions: {
    marginTop: 20,
    gap: 12,
  },
  learnBtn: {
    marginBottom: 0,
  },
});

import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useVocabulary } from '../context/VocabularyContext';
import PrimaryButton from '../components/PrimaryButton';

const MODES = [
  { key: 'all', label: 'Học toàn bộ bộ từ', icon: 'library-books' },
  { key: 'unlearned', label: 'Học từ chưa học', icon: 'fiber-new' },
  { key: 'skipped', label: 'Học từ đã bỏ qua', icon: 'undo' },
  { key: 'starred', label: 'Học từ đánh dấu sao', icon: 'star' },
  { key: 'due', label: 'Học từ đến hạn ôn', icon: 'schedule' },
  { key: 'custom_count', label: 'Học số lượng tùy chọn', icon: 'tune' },
  { key: 'manual', label: 'Chọn từ thủ công', icon: 'checklist' },
];

const SOURCE_OPTIONS = [
  { key: 'all', label: 'Toàn bộ từ' },
  { key: 'unlearned', label: 'Từ chưa học' },
  { key: 'skipped', label: 'Từ bỏ qua' },
  { key: 'due', label: 'Từ đến hạn ôn' },
];

function getWordStatus(word) {
  const now = Date.now();
  if (word.isSkipped) return 'Bỏ qua';
  if (word.nextReviewAt && word.nextReviewAt <= now) return 'Đến hạn ôn';
  if ((word.memoryLevel || 0) > 0) return 'Đã học';
  return 'Chưa học';
}

function getStatusStyle(status) {
  switch (status) {
    case 'Đã học': return { color: '#0D702C', bg: '#D5F5E3' };
    case 'Chưa học': return { color: '#666', bg: '#F0F0F0' };
    case 'Bỏ qua': return { color: '#A22025', bg: '#FADBD8' };
    case 'Đến hạn ôn': return { color: '#E65100', bg: '#FFF3E0' };
    default: return { color: '#666', bg: '#F0F0F0' };
  }
}

export default function LearningModeScreen({ navigation, route }) {
  const { setIds } = route.params || {};
  const { getSetById } = useVocabulary();

  const [mode, setMode] = useState('all');
  const [customCount, setCustomCount] = useState('10');
  const [customSource, setCustomSource] = useState('all');
  const [manualSelectedIds, setManualSelectedIds] = useState([]);

  // All words from selected sets
  const allWords = useMemo(() => {
    return (setIds || []).flatMap((id) => {
      const set = getSetById(id);
      return (set?.words || []).map((word) => ({ ...word, setId: id }));
    });
  }, [setIds]);

  const setTitles = useMemo(
    () => (setIds || []).map((id) => getSetById(id)?.title).filter(Boolean).join(', '),
    [setIds]
  );

  // Stats
  const now = Date.now();
  const stats = useMemo(() => ({
    total: allWords.length,
    learned: allWords.filter((w) => (w.memoryLevel || 0) > 0 && !w.isSkipped).length,
    unlearned: allWords.filter((w) => (w.memoryLevel || 0) === 0 && !w.isSkipped).length,
    skipped: allWords.filter((w) => w.isSkipped).length,
    starred: allWords.filter((w) => w.isStarred).length,
    due: allWords.filter((w) => w.nextReviewAt && w.nextReviewAt <= now && !w.isSkipped).length,
  }), [allWords]);

  // Source filter (for custom_count mode)
  const getSourceWords = (source) => {
    switch (source) {
      case 'unlearned': return allWords.filter((w) => (w.memoryLevel || 0) === 0 && !w.isSkipped);
      case 'skipped': return allWords.filter((w) => w.isSkipped);
      case 'due': return allWords.filter((w) => w.nextReviewAt && w.nextReviewAt <= now && !w.isSkipped);
      default: return allWords;
    }
  };

  // Selected words based on current mode
  const selectedWords = useMemo(() => {
    switch (mode) {
      case 'all':
        return allWords;
      case 'unlearned':
        return allWords.filter((w) => (w.memoryLevel || 0) === 0 && !w.isSkipped);
      case 'skipped':
        return allWords.filter((w) => w.isSkipped);
      case 'due':
        return allWords.filter((w) => w.nextReviewAt && w.nextReviewAt <= now && !w.isSkipped);
      case 'starred':
        return allWords.filter((w) => w.isStarred);
      case 'custom_count': {
        const count = parseInt(customCount) || 0;
        const source = getSourceWords(customSource);
        if (count <= 0) return [];
        return [...source].sort(() => Math.random() - 0.5).slice(0, count);
      }
      case 'manual':
        return allWords.filter((w) => manualSelectedIds.includes(w.id));
      default:
        return allWords;
    }
  }, [mode, allWords, customCount, customSource, manualSelectedIds]);

  const totalQuizTasks = selectedWords.length * 5;

  // Manual selection helpers
  const toggleManualWord = (wordId) => {
    setManualSelectedIds((prev) =>
      prev.includes(wordId) ? prev.filter((id) => id !== wordId) : [...prev, wordId]
    );
  };
  const selectAllManual = () => setManualSelectedIds(allWords.map((w) => w.id));
  const deselectAllManual = () => setManualSelectedIds([]);
  const selectUnlearnedManual = () =>
    setManualSelectedIds(allWords.filter((w) => (w.memoryLevel || 0) === 0 && !w.isSkipped).map((w) => w.id));
  const selectSkippedManual = () =>
    setManualSelectedIds(allWords.filter((w) => w.isSkipped).map((w) => w.id));
  const selectDueManual = () =>
    setManualSelectedIds(allWords.filter((w) => w.nextReviewAt && w.nextReviewAt <= now && !w.isSkipped).map((w) => w.id));
  const selectStarredManual = () =>
    setManualSelectedIds(allWords.filter((w) => w.isStarred).map((w) => w.id));

  function getModeCount(key) {
    switch (key) {
      case 'all': return stats.total;
      case 'unlearned': return stats.unlearned;
      case 'skipped': return stats.skipped;
      case 'starred': return stats.starred;
      case 'due': return stats.due;
      default: return null;
    }
  }

  function handleStart() {
    if (selectedWords.length === 0) {
      Alert.alert('Chưa có từ', 'Không có từ nào phù hợp với lựa chọn của bạn. Vui lòng chọn lại.');
      return;
    }
    navigation.replace('Learning', {
      setIds,
      wordIds: selectedWords.map((w) => w.id),
    });
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={22} color="#3478F6" />
        </TouchableOpacity>
        <Text style={styles.title}>Chọn cách học</Text>
      </View>

      {/* Set Info Card */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle} numberOfLines={2}>{setTitles || 'Bộ từ'}</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{stats.total}</Text>
            <Text style={styles.statLbl}>Tổng từ</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#0D702C' }]}>{stats.learned}</Text>
            <Text style={styles.statLbl}>Đã học</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{stats.unlearned}</Text>
            <Text style={styles.statLbl}>Chưa học</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#A22025' }]}>{stats.skipped}</Text>
            <Text style={styles.statLbl}>Bỏ qua</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#E65100' }]}>{stats.due}</Text>
            <Text style={styles.statLbl}>Đến hạn</Text>
          </View>
        </View>
      </View>

      {/* Mode Selection */}
      <Text style={styles.sectionLabel}>Chọn chế độ học</Text>
      {MODES.map((m) => {
        const count = getModeCount(m.key);
        const isActive = mode === m.key;
        return (
          <TouchableOpacity
            key={m.key}
            style={[styles.modeOption, isActive && styles.modeOptionActive]}
            onPress={() => setMode(m.key)}
          >
            <MaterialIcons
              name={isActive ? 'radio-button-checked' : 'radio-button-unchecked'}
              size={22}
              color={isActive ? '#3478F6' : '#C4C4C4'}
            />
            <MaterialIcons name={m.icon} size={20} color={isActive ? '#3478F6' : '#888'} style={{ marginLeft: 10 }} />
            <Text style={[styles.modeLabel, isActive && styles.modeLabelActive]}>{m.label}</Text>
            {count !== null && (
              <View style={[styles.modeBadge, count === 0 && styles.modeBadgeEmpty]}>
                <Text style={[styles.modeBadgeText, count === 0 && styles.modeBadgeTextEmpty]}>{count}</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}

      {/* Custom Count Options */}
      {mode === 'custom_count' && (
        <View style={styles.subSection}>
          <Text style={styles.subLabel}>Số từ muốn học</Text>
          <View style={styles.chipRow}>
            {['5', '10', '20', '50'].map((n) => (
              <TouchableOpacity
                key={n}
                style={[styles.chip, customCount === n && styles.chipActive]}
                onPress={() => setCustomCount(n)}
              >
                <Text style={[styles.chipText, customCount === n && styles.chipTextActive]}>{n}</Text>
              </TouchableOpacity>
            ))}
            <TextInput
              style={styles.countInput}
              value={customCount}
              onChangeText={setCustomCount}
              keyboardType="numeric"
              placeholder="Nhập"
              selectTextOnFocus
            />
          </View>

          <Text style={[styles.subLabel, { marginTop: 14 }]}>Nguồn lấy từ</Text>
          <View style={styles.chipRow}>
            {SOURCE_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.key}
                style={[styles.chip, customSource === opt.key && styles.chipActive]}
                onPress={() => setCustomSource(opt.key)}
              >
                <Text style={[styles.chipText, customSource === opt.key && styles.chipTextActive]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.availableText}>
            Có {getSourceWords(customSource).length} từ khả dụng
          </Text>
        </View>
      )}

      {/* Manual Selection */}
      {mode === 'manual' && (
        <View style={styles.subSection}>
          <View style={styles.chipRow}>
            <TouchableOpacity style={styles.chipSmall} onPress={selectAllManual}>
              <Text style={styles.chipSmallText}>Tất cả</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.chipSmall} onPress={deselectAllManual}>
              <Text style={styles.chipSmallText}>Bỏ tất cả</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.chipSmall} onPress={selectUnlearnedManual}>
              <Text style={styles.chipSmallText}>Chưa học</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.chipSmall} onPress={selectSkippedManual}>
              <Text style={styles.chipSmallText}>Bỏ qua</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.chipSmall} onPress={selectDueManual}>
              <Text style={styles.chipSmallText}>Đến hạn</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.chipSmall} onPress={selectStarredManual}>
              <Text style={styles.chipSmallText}>Đánh sao</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.manualCount}>Đã chọn: {manualSelectedIds.length}/{allWords.length}</Text>

          {allWords.map((word) => {
            const isChecked = manualSelectedIds.includes(word.id);
            const status = getWordStatus(word);
            const sStyle = getStatusStyle(status);
            return (
              <TouchableOpacity
                key={`${word.setId}-${word.id}`}
                style={[styles.wordItem, isChecked && styles.wordItemChecked]}
                onPress={() => toggleManualWord(word.id)}
                activeOpacity={0.7}
              >
                <MaterialIcons
                  name={isChecked ? 'check-box' : 'check-box-outline-blank'}
                  size={22}
                  color={isChecked ? '#3478F6' : '#C4C4C4'}
                />
                <View style={styles.wordInfo}>
                  <Text style={styles.wordEn}>{word.word}</Text>
                  <Text style={styles.wordVi} numberOfLines={1}>{word.vietnameseMeaning}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: sStyle.bg }]}>
                  <Text style={[styles.statusBadgeText, { color: sStyle.color }]}>{status}</Text>
                </View>
                {(word.memoryLevel || 0) > 0 && (
                  <Text style={styles.memLevel}>Cấp {word.memoryLevel}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Summary */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Bạn sắp học</Text>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNum}>{selectedWords.length}</Text>
            <Text style={styles.summaryLbl}>từ</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNum}>{totalQuizTasks}</Text>
            <Text style={styles.summaryLbl}>bài quiz</Text>
          </View>
        </View>
      </View>

      <PrimaryButton
        title={selectedWords.length > 0 ? `Bắt đầu học (${selectedWords.length} từ • ${totalQuizTasks} bài)` : 'Chưa chọn từ nào'}
        onPress={handleStart}
        style={styles.startButton}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F7F7F7' },
  content: { padding: 16, paddingBottom: 40 },

  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  backButton: { marginRight: 12, padding: 8, backgroundColor: '#E8F0FF', borderRadius: 14 },
  title: { fontSize: 22, fontWeight: '800', color: '#141414' },

  // Info card
  infoCard: { backgroundColor: '#ffffff', borderRadius: 22, padding: 18, marginBottom: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 2 },
  infoTitle: { fontSize: 17, fontWeight: '700', color: '#141414', marginBottom: 14 },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  statBox: { alignItems: 'center', flex: 1 },
  statNum: { fontSize: 20, fontWeight: '800', color: '#141414' },
  statLbl: { fontSize: 11, color: '#7d7d7d', marginTop: 3 },

  // Section
  sectionLabel: { fontSize: 16, fontWeight: '700', color: '#141414', marginBottom: 10 },

  // Mode options
  modeOption: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderRadius: 16, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: 'transparent' },
  modeOptionActive: { borderColor: '#3478F6', backgroundColor: '#F2F7FF' },
  modeLabel: { flex: 1, marginLeft: 10, fontSize: 15, color: '#333' },
  modeLabelActive: { color: '#3478F6', fontWeight: '600' },
  modeBadge: { backgroundColor: '#E8F0FF', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  modeBadgeEmpty: { backgroundColor: '#F0F0F0' },
  modeBadgeText: { fontSize: 13, fontWeight: '700', color: '#3478F6' },
  modeBadgeTextEmpty: { color: '#999' },

  // Sub-sections (custom count / manual)
  subSection: { backgroundColor: '#ffffff', borderRadius: 18, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E8F0FF' },
  subLabel: { fontSize: 14, fontWeight: '600', color: '#555', marginBottom: 8 },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  chip: { backgroundColor: '#F2F7FF', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 8, marginRight: 8, marginBottom: 8 },
  chipActive: { backgroundColor: '#3478F6' },
  chipText: { fontSize: 14, fontWeight: '600', color: '#3478F6' },
  chipTextActive: { color: '#ffffff' },

  chipSmall: { backgroundColor: '#F2F7FF', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, marginRight: 6, marginBottom: 8 },
  chipSmallText: { fontSize: 12, fontWeight: '600', color: '#3478F6' },

  countInput: { backgroundColor: '#F2F7FF', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8, fontSize: 14, color: '#141414', fontWeight: '600', minWidth: 60, textAlign: 'center', borderWidth: 1, borderColor: '#E1E8F1' },
  availableText: { marginTop: 6, fontSize: 12, color: '#888' },

  manualCount: { fontSize: 13, fontWeight: '600', color: '#3478F6', marginBottom: 10 },

  // Word items (manual selection)
  wordItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: '#F2F2F2' },
  wordItemChecked: { backgroundColor: '#F8FBFF' },
  wordInfo: { flex: 1, marginLeft: 10 },
  wordEn: { fontSize: 15, fontWeight: '600', color: '#141414' },
  wordVi: { fontSize: 13, color: '#7d7d7d', marginTop: 2 },
  statusBadge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 6 },
  statusBadgeText: { fontSize: 10, fontWeight: '700' },
  memLevel: { fontSize: 11, color: '#888', marginLeft: 6, fontWeight: '600' },

  // Summary card
  summaryCard: { backgroundColor: '#ffffff', borderRadius: 20, padding: 18, marginTop: 12, marginBottom: 8, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 2 },
  summaryTitle: { fontSize: 14, fontWeight: '600', color: '#888', textAlign: 'center', marginBottom: 10 },
  summaryRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  summaryItem: { alignItems: 'center', paddingHorizontal: 24 },
  summaryNum: { fontSize: 28, fontWeight: '800', color: '#3478F6' },
  summaryLbl: { fontSize: 13, color: '#7d7d7d', marginTop: 2 },
  summaryDivider: { width: 1, height: 36, backgroundColor: '#E8F0FF' },

  startButton: { marginTop: 8 },
});

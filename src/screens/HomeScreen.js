import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image, Alert, Modal } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useVocabulary } from '../context/VocabularyContext';
import { getSetStats, getCombinedStats } from '../utils/setStats';
import { buildMemoryChart } from '../utils/spacedRepetition';
import PrimaryButton from '../components/PrimaryButton';
import MemoryChart from '../components/MemoryChart';
import { speakText } from '../utils/speech';
import { getSpeakableEnglish } from '../utils/wordParser';

export default function HomeScreen({ navigation }) {
  const { vocabularySets, settings, updateSettings, getRecentWords, updateWord } = useVocabulary();
  const [selectedSetIds, setSelectedSetIds] = useState([]);
  const [skippedModalSetId, setSkippedModalSetId] = useState(null);

  useEffect(() => {
    const savedIds = settings.selectedSets || [];
    setSelectedSetIds(savedIds.filter((id) => vocabularySets.some((set) => set.id === id)));
  }, [vocabularySets, settings.selectedSets]);

  // Combined stats for selected sets (used in summary card)
  const selectedSets = useMemo(
    () => vocabularySets.filter((set) => selectedSetIds.includes(set.id)),
    [vocabularySets, selectedSetIds]
  );
  const combinedStats = useMemo(() => getCombinedStats(selectedSets), [selectedSets]);

  // Overall stats for the summary ProgressCard
  const allWords = vocabularySets.flatMap((set) => set.words);
  const overallStats = useMemo(() => getCombinedStats(vocabularySets), [vocabularySets]);
  const memoryChartData = buildMemoryChart(allWords);

  const recentWords = getRecentWords();

  const toggleSetSelection = (setId) => {
    const nextSelection = selectedSetIds.includes(setId)
      ? selectedSetIds.filter((id) => id !== setId)
      : [...selectedSetIds, setId];
    setSelectedSetIds(nextSelection);
    updateSettings({ selectedSets: nextSelection });
  };

  const selectAllSets = () => {
    const allSetIds = vocabularySets.map((set) => set.id);
    setSelectedSetIds(allSetIds);
    updateSettings({ selectedSets: allSetIds });
  };

  const handleStartLearning = () => {
    if (selectedSetIds.length === 0) {
      Alert.alert('Chọn bộ từ', 'Vui lòng chọn ít nhất một bộ từ để học trước khi nhấn Học ngay.');
      return;
    }
    navigation.navigate('Vocabulary', {
      screen: 'LearningMode',
      params: { setIds: selectedSetIds }
    });
  };

  const handleUnSkip = (setId, wordId) => {
    updateWord(setId, wordId, { isSkipped: false });
  };

  // Skipped words modal data
  const skippedModalSet = vocabularySets.find((s) => s.id === skippedModalSetId);
  const skippedModalWords = skippedModalSet ? skippedModalSet.words.filter((w) => w.isSkipped) : [];

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.hero}> 
        <View style={styles.heroHeader}>
          <Text style={styles.logo}>4English</Text>
          <TouchableOpacity style={styles.notifyButton}>
            <MaterialIcons name="notifications" size={22} color="#3478F6" />
          </TouchableOpacity>
        </View>
        <Text style={styles.heroText}>Học ít - Nhớ sâu từ vựng với phương pháp khoa học <Text style={styles.emphasis}>Spaced Repetition</Text></Text>
      </View>

      {/* Overall Progress Card */}
      <View style={styles.progressCard}>
        <View style={styles.progressTopRow}>
          <View>
            <Text style={styles.progressLabel}>Đã học</Text>
            <Text style={styles.progressCount}>{overallStats.learnedCount}/{overallStats.totalWords}</Text>
          </View>
          <View style={styles.circleWrapper}>
            <View style={[styles.circle, { borderColor: overallStats.progressPercent ? '#FFA726' : '#e6e6e6' }]}>
              <Text style={styles.circleText}>{overallStats.progressPercent}%</Text>
            </View>
          </View>
        </View>
        <MemoryChart data={memoryChartData} />
        <TouchableOpacity style={styles.skipButton} onPress={() => navigation.navigate('Vocabulary', { screen: 'SkippedWords' })}>
          <Text style={styles.skipLabel}>Tất cả từ bỏ qua ({overallStats.skippedCount})</Text>
        </TouchableOpacity>
      </View>

      {/* Selected sets combined summary */}
      {selectedSetIds.length > 1 && (
        <View style={styles.combinedCard}>
          <Text style={styles.combinedTitle}>Tổng hợp {selectedSetIds.length} bộ đã chọn</Text>
          <View style={styles.combinedRow}>
            <Text style={styles.combinedStat}>Tổng từ: {combinedStats.totalWords}</Text>
            <Text style={styles.combinedStat}>Đã học: {combinedStats.learnedCount}</Text>
            <Text style={styles.combinedStat}>Bỏ qua: {combinedStats.skippedCount}</Text>
          </View>
          <View style={styles.combinedMemoryRow}>
            {[1, 2, 3, 4, 5].map((lvl) => (
              <Text key={lvl} style={styles.memoryPill}>{lvl}:{combinedStats.memoryStats[`level${lvl}`]}</Text>
            ))}
            <Text style={styles.memoryPill}>Nhớ sâu:{combinedStats.memoryStats.mastered}</Text>
          </View>
        </View>
      )}

      <View style={styles.reviewCard}>
        <Image source={{ uri: 'https://images.unsplash.com/photo-1584306670559-2f763f3e73da' }} style={styles.reviewImage} />
        <View style={styles.reviewTextBlock}>
          <Text style={styles.reviewTitle}>Bắt đầu học để ghi nhớ từ trong kho từ vựng của bạn nhé</Text>
          <PrimaryButton
            title={selectedSetIds.length ? `Học ngay (${selectedSetIds.length} bộ)` : 'Học ngay'}
            onPress={handleStartLearning}
            style={styles.reviewButton}
          />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Chọn bộ từ để học</Text>
        <TouchableOpacity onPress={selectAllSets}>
          <Text style={styles.link}>Chọn tất cả</Text>
        </TouchableOpacity>
      </View>

      {vocabularySets.length ? (
        vocabularySets.map((set) => {
          const isSelected = selectedSetIds.includes(set.id);
          const stats = getSetStats(set);
          return (
            <TouchableOpacity
              key={set.id}
              style={[styles.setCard, isSelected && styles.setCardSelected]}
              onPress={() => toggleSetSelection(set.id)}
              activeOpacity={0.7}
            >
              {/* Header row */}
              <View style={styles.setCardHeader}>
                <View style={styles.setCardInfo}>
                  <Text style={styles.setCardTitle}>{set.title}</Text>
                  <Text style={styles.setCardSubtitle}>{set.category} • {stats.totalWords} từ</Text>
                </View>
                <View style={styles.setCardHeaderRight}>
                  <View style={[styles.miniCircle, { borderColor: stats.progressPercent > 0 ? '#FFA726' : '#e0e0e0' }]}>
                    <Text style={styles.miniCircleText}>{stats.progressPercent}%</Text>
                  </View>
                  <MaterialIcons
                    name={isSelected ? 'check-circle' : 'radio-button-unchecked'}
                    size={24}
                    color={isSelected ? '#3478F6' : '#C4C4C4'}
                    style={{ marginLeft: 10 }}
                  />
                </View>
              </View>

              {/* Stats row */}
              {stats.totalWords > 0 && (
                <>
                  <View style={styles.statsRow}>
                    <View style={styles.statItem}>
                      <Text style={styles.statValue}>{stats.learnedCount}/{stats.totalWords}</Text>
                      <Text style={styles.statLabel}>Đã học</Text>
                    </View>
                    <View style={styles.statItem}>
                      <Text style={styles.statValue}>{stats.unlearnedCount}</Text>
                      <Text style={styles.statLabel}>Chưa học</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.statItem}
                      onPress={(e) => {
                        e.stopPropagation && e.stopPropagation();
                        if (stats.skippedCount > 0) setSkippedModalSetId(set.id);
                      }}
                      disabled={stats.skippedCount === 0}
                    >
                      <Text style={[styles.statValue, stats.skippedCount > 0 && styles.statValueLink]}>{stats.skippedCount}</Text>
                      <Text style={[styles.statLabel, stats.skippedCount > 0 && styles.statLabelLink]}>Bỏ qua</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Progress bar */}
                  <View style={styles.setProgressBg}>
                    <View style={[styles.setProgressFill, { width: `${stats.progressPercent}%` }]} />
                  </View>

                  {/* Memory levels row */}
                  <View style={styles.memoryRow}>
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <View key={lvl} style={styles.memoryChip}>
                        <Text style={styles.memoryChipLabel}>{lvl}</Text>
                        <Text style={styles.memoryChipCount}>{stats.memoryStats[`level${lvl}`]}</Text>
                      </View>
                    ))}
                    <View style={[styles.memoryChip, styles.memoryChipMastered]}>
                      <Text style={styles.memoryChipLabelMastered}>Sâu</Text>
                      <Text style={styles.memoryChipCountMastered}>{stats.memoryStats.mastered}</Text>
                    </View>
                  </View>
                </>
              )}

              {stats.totalWords === 0 && (
                <Text style={styles.emptySetText}>Chưa có từ nào trong bộ này.</Text>
              )}
            </TouchableOpacity>
          );
        })
      ) : (
        <Text style={styles.emptyText}>Bạn chưa có bộ từ nào. Tạo bộ từ mới để bắt đầu.</Text>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Các từ gần đây</Text>
      </View>
      {recentWords.length ? (
        recentWords.map((word) => (
          <View key={word.id} style={styles.recentItem}>
            <Text style={styles.recentWord}>{word.word}</Text>
            <Text style={styles.recentMeta}>{word.vietnameseMeaning}</Text>
          </View>
        ))
      ) : (
        <View style={styles.emptyCard}>
          <MaterialIcons name="folder-open" size={32} color="#3478F6" />
          <Text style={styles.emptyTitle}>Bạn chưa lưu từ nào.</Text>
          <Text style={styles.emptyText}>Khi bạn học, hãy lưu lại từ mới để ôn tập nhé.</Text>
        </View>
      )}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Bộ từ của bạn</Text>
      </View>
      <View style={styles.actionsRow}>
        <PrimaryButton title="Tạo bộ từ mới" onPress={() => navigation.navigate('Vocabulary', { screen: 'CreateSet' })} style={styles.actionButton} />
        <PrimaryButton title="Tải bộ từ" onPress={() => navigation.navigate('Vocabulary', { screen: 'VocabularySets' })} style={styles.actionButton} />
      </View>
      <TouchableOpacity style={styles.folderCard} onPress={() => navigation.navigate('Vocabulary', { screen: 'VocabularyMain' })}>
        <View style={styles.folderIcon}>
          <MaterialIcons name="folder" size={24} color="#3478F6" />
        </View>
        <View style={styles.folderBody}>
          <Text style={styles.folderTitle}>Mặc định</Text>
          <Text style={styles.folderSubtitle}>Bộ từ khởi đầu cho hành trình học</Text>
        </View>
        <MaterialIcons name="more-vert" size={22} color="#8a8a8a" />
      </TouchableOpacity>

      {/* Skipped Words Modal per set */}
      <Modal visible={!!skippedModalSetId} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Từ bỏ qua — {skippedModalSet?.title}</Text>
              <TouchableOpacity onPress={() => setSkippedModalSetId(null)} style={styles.modalClose}>
                <MaterialIcons name="close" size={22} color="#3478F6" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody}>
              {skippedModalWords.length > 0 ? (
                skippedModalWords.map((word) => (
                  <View key={word.id} style={styles.skippedItem}>
                    <View style={styles.skippedInfo}>
                      <Text style={styles.skippedWord}>{word.word}</Text>
                      <Text style={styles.skippedMeaning}>{word.vietnameseMeaning}</Text>
                    </View>
                    <View style={styles.skippedActions}>
                      <TouchableOpacity onPress={() => speakText(getSpeakableEnglish(word))} style={styles.skippedIconBtn}>
                        <MaterialIcons name="volume-up" size={20} color="#3478F6" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.unlearnBtn}
                        onPress={() => handleUnSkip(skippedModalSetId, word.id)}
                      >
                        <Text style={styles.unlearnBtnText}>Học lại</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              ) : (
                <View style={styles.modalEmpty}>
                  <MaterialIcons name="mood" size={32} color="#3478F6" />
                  <Text style={styles.modalEmptyText}>Không có từ nào bị bỏ qua.</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F7F7F7' },
  content: { padding: 16, paddingBottom: 32 },
  hero: { padding: 20, borderRadius: 28, backgroundColor: '#3478F6', marginBottom: 16 },
  heroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { fontSize: 28, fontWeight: '800', color: '#ffffff' },
  notifyButton: { backgroundColor: '#ffffff', padding: 10, borderRadius: 16 },
  heroText: { color: '#E9F2FF', fontSize: 16, marginTop: 16, lineHeight: 22 },
  emphasis: { textDecorationLine: 'underline', color: '#D7E8FF', fontWeight: '700' },

  // Progress Card (overall)
  progressCard: { borderRadius: 22, backgroundColor: '#ffffff', padding: 18, marginVertical: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  progressTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  progressLabel: { color: '#7d7d7d', fontSize: 14 },
  progressCount: { fontSize: 28, fontWeight: '700', color: '#141414', marginTop: 6 },
  circleWrapper: { width: 78, height: 78, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 70, height: 70, borderRadius: 35, borderWidth: 5, alignItems: 'center', justifyContent: 'center' },
  circleText: { fontSize: 14, fontWeight: '700', color: '#141414' },
  skipButton: { marginTop: 16, backgroundColor: '#F2F7FF', paddingVertical: 12, borderRadius: 16, alignItems: 'center' },
  skipLabel: { color: '#3478F6', fontWeight: '700' },

  // Combined selected stats
  combinedCard: { backgroundColor: '#ffffff', borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E8F0FF' },
  combinedTitle: { fontSize: 14, fontWeight: '700', color: '#3478F6', marginBottom: 10 },
  combinedRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  combinedStat: { fontSize: 13, color: '#333' },
  combinedMemoryRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  memoryPill: { fontSize: 11, color: '#666', backgroundColor: '#F2F7FF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, marginRight: 6, marginBottom: 4 },

  // Review card
  reviewCard: { flexDirection: 'row', backgroundColor: '#ffffff', borderRadius: 24, padding: 16, marginTop: 12, alignItems: 'center' },
  reviewImage: { width: 90, height: 90, borderRadius: 18, marginRight: 16 },
  reviewTextBlock: { flex: 1 },
  reviewTitle: { fontSize: 15, color: '#141414', fontWeight: '600', marginBottom: 12 },
  reviewButton: { width: '100%' },

  // Section
  sectionHeader: { marginTop: 18, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#141414' },
  link: { color: '#3478F6', fontWeight: '700' },

  // Set Card — enhanced with stats
  setCard: { backgroundColor: '#ffffff', borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: 'transparent', shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 8, elevation: 2 },
  setCardSelected: { borderColor: '#3478F6', backgroundColor: '#F2F7FF' },
  setCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  setCardInfo: { flex: 1, paddingRight: 10 },
  setCardTitle: { fontSize: 16, fontWeight: '700', color: '#141414' },
  setCardSubtitle: { marginTop: 4, color: '#6d6d6d', fontSize: 13 },
  setCardHeaderRight: { flexDirection: 'row', alignItems: 'center' },

  // Mini progress circle
  miniCircle: { width: 42, height: 42, borderRadius: 21, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  miniCircleText: { fontSize: 10, fontWeight: '700', color: '#141414' },

  // Stats row
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 14, paddingVertical: 10, backgroundColor: '#F8FAFF', borderRadius: 14 },
  statItem: { alignItems: 'center', minWidth: 60 },
  statValue: { fontSize: 16, fontWeight: '700', color: '#141414' },
  statValueLink: { color: '#3478F6' },
  statLabel: { fontSize: 11, color: '#7d7d7d', marginTop: 2 },
  statLabelLink: { color: '#3478F6' },

  // Progress bar inside set card
  setProgressBg: { height: 6, borderRadius: 3, backgroundColor: '#E8F0FF', marginTop: 12, overflow: 'hidden' },
  setProgressFill: { height: '100%', backgroundColor: '#FFA726', borderRadius: 3 },

  // Memory chips
  memoryRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  memoryChip: { alignItems: 'center', backgroundColor: '#F2F7FF', borderRadius: 10, paddingVertical: 4, paddingHorizontal: 8, minWidth: 40 },
  memoryChipLabel: { fontSize: 10, color: '#7d7d7d', fontWeight: '600' },
  memoryChipCount: { fontSize: 13, fontWeight: '700', color: '#141414', marginTop: 1 },
  memoryChipMastered: { backgroundColor: '#FFF3E0' },
  memoryChipLabelMastered: { fontSize: 10, color: '#E65100', fontWeight: '600' },
  memoryChipCountMastered: { fontSize: 13, fontWeight: '700', color: '#E65100', marginTop: 1 },

  emptySetText: { marginTop: 10, color: '#9d9d9d', fontStyle: 'italic', fontSize: 13 },

  // Recent words
  recentItem: { backgroundColor: '#ffffff', borderRadius: 20, padding: 16, marginBottom: 12 },
  recentWord: { fontSize: 16, fontWeight: '700' },
  recentMeta: { marginTop: 6, color: '#6d6d6d' },
  emptyCard: { backgroundColor: '#ffffff', padding: 18, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { marginTop: 10, fontSize: 16, fontWeight: '700' },
  emptyText: { marginTop: 6, fontSize: 14, color: '#7d7d7d', textAlign: 'center' },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  actionButton: { flex: 1, marginRight: 10 },
  folderCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 18, flexDirection: 'row', alignItems: 'center' },
  folderIcon: { width: 50, height: 50, borderRadius: 16, backgroundColor: '#E8F0FF', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  folderBody: { flex: 1 },
  folderTitle: { fontSize: 16, fontWeight: '700', color: '#141414' },
  folderSubtitle: { marginTop: 6, color: '#7d7d7d', fontSize: 13 },

  // Skipped Words Modal
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  modalContainer: { backgroundColor: '#ffffff', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '70%', paddingBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#141414', flex: 1 },
  modalClose: { padding: 8, backgroundColor: '#F2F7FF', borderRadius: 14 },
  modalBody: { paddingHorizontal: 18, paddingTop: 12 },
  skippedItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  skippedInfo: { flex: 1 },
  skippedWord: { fontSize: 15, fontWeight: '700', color: '#141414' },
  skippedMeaning: { fontSize: 13, color: '#7d7d7d', marginTop: 2 },
  skippedActions: { flexDirection: 'row', alignItems: 'center' },
  skippedIconBtn: { padding: 8, backgroundColor: '#F2F7FF', borderRadius: 12, marginRight: 8 },
  unlearnBtn: { paddingVertical: 6, paddingHorizontal: 14, backgroundColor: '#3478F6', borderRadius: 14 },
  unlearnBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  modalEmpty: { alignItems: 'center', paddingVertical: 30 },
  modalEmptyText: { marginTop: 10, color: '#7d7d7d', fontSize: 14 },
});

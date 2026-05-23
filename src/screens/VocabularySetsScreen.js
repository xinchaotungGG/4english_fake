import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useVocabulary } from '../context/VocabularyContext';
import SearchBar from '../components/SearchBar';
import { getSetStats } from '../utils/setStats';

function confirmDialog(message) {
  if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
    return window.confirm(message);
  }
  return null;
}

export default function VocabularySetsScreen({ navigation }) {
  const { vocabularySets, deleteSet } = useVocabulary();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return vocabularySets;
    return vocabularySets.filter((set) =>
      (set.title || set.name || '').toLowerCase().includes(q)
    );
  }, [search, vocabularySets]);

  const handleDeleteSet = (setId, setTitle) => {
    const message = `Bạn sắp xóa bộ từ "${setTitle}". Hành động này không thể hoàn tác.`;
    const confirmed = confirmDialog(message);
    if (confirmed === true) {
      deleteSet(setId);
      Alert.alert('Thành công', 'Đã xóa bộ từ');
      return;
    }
    if (confirmed === false) return;

    Alert.alert(
      'Xóa bộ từ',
      message,
      [
        { text: 'Hủy', onPress: () => {}, style: 'cancel' },
        {
          text: 'Xóa',
          onPress: () => {
            deleteSet(setId);
            Alert.alert('Thành công', 'Đã xóa bộ từ');
          },
          style: 'destructive'
        }
      ]
    );
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={22} color="#3478F6" />
        </TouchableOpacity>
        <Text style={styles.title}>Bộ từ vựng</Text>
        <TouchableOpacity onPress={() => navigation.navigate('CreateSet')} style={styles.addButton}>
          <MaterialIcons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <SearchBar value={search} onChangeText={setSearch} placeholder="Tìm kiếm bộ từ" />

      {/* Section title */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Bộ từ của bạn</Text>
        <Text style={styles.sectionCount}>{filtered.length} bộ</Text>
      </View>

      {/* Full list — no limit */}
      {filtered.length > 0 ? (
        filtered.map((set) => {
          const stats = getSetStats(set);
          const setTitle = set.title || set.name || 'Bộ từ chưa đặt tên';
          return (
            <View key={set.id} style={styles.cardWrapper}>
              <TouchableOpacity
                style={styles.card}
                onPress={() => navigation.navigate('VocabularySetDetail', { setId: set.id })}
                activeOpacity={0.7}
              >
                {/* Top row: title + progress circle */}
                <View style={styles.cardTopRow}>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{setTitle}</Text>
                    <Text style={styles.cardSubtitle}>Tự tạo · {stats.totalWords} từ</Text>
                  </View>
                  <View style={[styles.miniCircle, { borderColor: stats.progressPercent > 0 ? '#FFA726' : '#e0e0e0' }]}>
                    <Text style={styles.miniCircleText}>{stats.progressPercent}%</Text>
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
                      <View style={styles.statItem}>
                        <Text style={styles.statValue}>{stats.skippedCount}</Text>
                        <Text style={styles.statLabel}>Bỏ qua</Text>
                      </View>
                    </View>

                    {/* Progress bar */}
                    <View style={styles.progressBg}>
                      <View style={[styles.progressFill, { width: `${stats.progressPercent}%` }]} />
                    </View>

                    {/* Memory levels */}
                    <View style={styles.memoryRow}>
                      {[1, 2, 3, 4, 5].map((lvl) => (
                        <View key={lvl} style={styles.memoryChip}>
                          <Text style={styles.memoryChipLabel}>{lvl}</Text>
                          <Text style={styles.memoryChipCount}>{stats.memoryStats[`level${lvl}`]}</Text>
                        </View>
                      ))}
                      <View style={[styles.memoryChip, styles.memoryChipMastered]}>
                        <Text style={styles.memoryChipLabelM}>Sâu</Text>
                        <Text style={styles.memoryChipCountM}>{stats.memoryStats.mastered}</Text>
                      </View>
                    </View>
                  </>
                )}

                {stats.totalWords === 0 && (
                  <Text style={styles.emptySetText}>Chưa có từ nào trong bộ này.</Text>
                )}
              </TouchableOpacity>

              {/* Delete button */}
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeleteSet(set.id, setTitle)}
              >
                <MaterialIcons name="close" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          );
        })
      ) : (
        <View style={styles.emptyCard}>
          <MaterialIcons name="folder-open" size={36} color="#3478F6" />
          <Text style={styles.emptyTitle}>
            {search ? 'Không tìm thấy bộ từ phù hợp.' : 'Bạn chưa có bộ từ nào.'}
          </Text>
          {!search && (
            <Text style={styles.emptyText}>Bấm nút + ở trên để tạo bộ từ mới.</Text>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F7F7F7' },
  content: { padding: 16, paddingBottom: 32 },

  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  backButton: { marginRight: 12, padding: 8, backgroundColor: '#E8F0FF', borderRadius: 14 },
  addButton: { padding: 8, backgroundColor: '#3478F6', borderRadius: 14 },
  title: { fontSize: 22, fontWeight: '800', color: '#141414', flex: 1 },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#141414' },
  sectionCount: { fontSize: 14, color: '#7d7d7d', fontWeight: '600' },

  // Card
  cardWrapper: { position: 'relative', marginBottom: 12 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardInfo: { flex: 1, paddingRight: 10 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#141414' },
  cardSubtitle: { marginTop: 4, color: '#6d6d6d', fontSize: 13 },

  miniCircle: { width: 42, height: 42, borderRadius: 21, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  miniCircleText: { fontSize: 10, fontWeight: '700', color: '#141414' },

  // Stats
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 14, paddingVertical: 10, backgroundColor: '#F8FAFF', borderRadius: 14 },
  statItem: { alignItems: 'center', minWidth: 60 },
  statValue: { fontSize: 15, fontWeight: '700', color: '#141414' },
  statLabel: { fontSize: 11, color: '#7d7d7d', marginTop: 2 },

  // Progress bar
  progressBg: { height: 6, borderRadius: 3, backgroundColor: '#E8F0FF', marginTop: 12, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#FFA726', borderRadius: 3 },

  // Memory chips
  memoryRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  memoryChip: { alignItems: 'center', backgroundColor: '#F2F7FF', borderRadius: 10, paddingVertical: 4, paddingHorizontal: 8, minWidth: 40 },
  memoryChipLabel: { fontSize: 10, color: '#7d7d7d', fontWeight: '600' },
  memoryChipCount: { fontSize: 13, fontWeight: '700', color: '#141414', marginTop: 1 },
  memoryChipMastered: { backgroundColor: '#FFF3E0' },
  memoryChipLabelM: { fontSize: 10, color: '#E65100', fontWeight: '600' },
  memoryChipCountM: { fontSize: 13, fontWeight: '700', color: '#E65100', marginTop: 1 },

  emptySetText: { marginTop: 10, color: '#9d9d9d', fontStyle: 'italic', fontSize: 13 },

  // Delete button
  deleteButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E74C3C',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },

  // Empty state
  emptyCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 28, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  emptyTitle: { marginTop: 14, fontSize: 16, fontWeight: '700', color: '#141414', textAlign: 'center' },
  emptyText: { marginTop: 8, color: '#7d7d7d', textAlign: 'center', fontSize: 14 },
});

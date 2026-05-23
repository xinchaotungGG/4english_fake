import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useVocabulary } from '../context/VocabularyContext';
import ProgressCard from '../components/ProgressCard';
import PrimaryButton from '../components/PrimaryButton';
import { buildMemoryChart } from '../utils/spacedRepetition';

export default function VocabularyScreen({ navigation }) {
  const { vocabularySets, getSkippedWords, getRecentWords } = useVocabulary();
  const defaultSet = vocabularySets[0] || null;
  const learned = vocabularySets.reduce((sum, set) => sum + set.words.filter((w) => w.memoryLevel > 0).length, 0);
  const total = vocabularySets.reduce((sum, set) => sum + set.totalWords, 0);
  const skippedWords = getSkippedWords();
  const recentWords = getRecentWords();
  const chartData = useMemo(() => buildMemoryChart(vocabularySets.flatMap((set) => set.words)), [vocabularySets]);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <View>
          <Text style={styles.title}>4English</Text>
          <Text style={styles.subtitle}>Học ít - Nhớ sâu từ vựng với phương pháp khoa học <Text style={styles.emphasis}>Spaced Repetition</Text></Text>
        </View>
        <TouchableOpacity>
          <MaterialIcons name="notifications" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>
      <ProgressCard
        learned={learned}
        total={total}
        onSkippedPress={() => navigation.navigate('SkippedWords')}
        memoryChartData={chartData}
        skipCount={skippedWords.length}
      />
      <View style={styles.reminderCard}>
        <Text style={styles.reminderTitle}>Bắt đầu học để ghi nhớ từ trong kho từ vựng của bạn nhé</Text>
        <PrimaryButton title="Học ngay" onPress={() => navigation.navigate('Learning', { setId: defaultSet?.id })} style={styles.startButton} />
      </View>
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Các từ gần đây</Text>
        <TouchableOpacity onPress={() => navigation.navigate('SkippedWords')}>
          <Text style={styles.link}>Xem tất cả</Text>
        </TouchableOpacity>
      </View>
      {recentWords.length ? recentWords.map((word) => (
        <View key={`${word.setId}-${word.id}`} style={styles.recentItem}>
          <Text style={styles.recentWord}>{word.word}</Text>
          <Text style={styles.recentMeta}>{word.vietnameseMeaning}</Text>
        </View>
      )) : (
        <View style={styles.emptyCard}>
          <MaterialIcons name="folder-open" size={32} color="#3478F6" />
          <Text style={styles.emptyTitle}>Bạn chưa lưu từ nào.</Text>
          <Text style={styles.emptyText}>Khi bạn học, hãy lưu lại từ mới để ôn tập nhé.</Text>
        </View>
      )}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Bộ từ của bạn</Text>
      </View>
      <View style={styles.buttonRow}>
        <PrimaryButton title="Tạo bộ từ mới" onPress={() => navigation.navigate('CreateSet')} style={styles.actionButton} />
        <PrimaryButton title="Tải bộ từ" onPress={() => navigation.navigate('VocabularySets')} style={styles.actionButton} />
      </View>
      <TouchableOpacity style={styles.folderCard} onPress={() => navigation.navigate('VocabularySetDetail', { setId: defaultSet?.id })}>
        <View style={styles.folderHeader}>
          <MaterialIcons name="folder" size={24} color="#3478F6" />
          <Text style={styles.folderTitle}>Mặc định</Text>
        </View>
        <Text style={styles.folderSubtitle}>Bấm để xem chi tiết bộ từ và học tiếp</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F7F7F7' },
  content: { padding: 16, paddingBottom: 32 },
  headerBlock: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 22, borderRadius: 28, backgroundColor: '#3478F6', marginBottom: 16 },
  title: { color: '#ffffff', fontSize: 28, fontWeight: '800' },
  subtitle: { color: '#D7E8FF', marginTop: 12, lineHeight: 20 },
  emphasis: { color: '#ffffff', textDecorationLine: 'underline' },
  reminderCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 18, marginBottom: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 12, elevation: 2 },
  reminderTitle: { color: '#141414', fontSize: 16, fontWeight: '600', marginBottom: 16 },
  startButton: { width: '100%' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  infoLabel: { fontSize: 16, fontWeight: '700', color: '#141414' },
  link: { color: '#3478F6', fontWeight: '700' },
  recentItem: { backgroundColor: '#ffffff', borderRadius: 22, padding: 16, marginBottom: 12 },
  recentWord: { fontSize: 16, fontWeight: '700' },
  recentMeta: { marginTop: 6, color: '#6d6d6d' },
  emptyCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 22, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { marginTop: 10, fontSize: 16, fontWeight: '700' },
  emptyText: { marginTop: 6, fontSize: 14, color: '#7d7d7d', textAlign: 'center' },
  sectionHeader: { marginTop: 22, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#141414' },
  buttonRow: { flexDirection: 'row', marginBottom: 16 },
  actionButton: { flex: 1, marginRight: 10 },
  folderCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 20, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 12, elevation: 2 },
  folderHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  folderIconSpacing: { marginLeft: 10 },
  folderTitle: { fontSize: 16, fontWeight: '700', color: '#141414' },
  folderSubtitle: { color: '#7d7d7d', marginTop: 4 }
});

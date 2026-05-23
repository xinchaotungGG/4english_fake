import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useVocabulary } from '../context/VocabularyContext';
import ProgressCard from '../components/ProgressCard';
import SearchBar from '../components/SearchBar';
import WordCard from '../components/WordCard';
import { buildMemoryChart } from '../utils/spacedRepetition';
import PrimaryButton from '../components/PrimaryButton';
import MemoryChart from '../components/MemoryChart';
import { speakText } from '../utils/speech';

export default function VocabularySetDetailScreen({ navigation, route }) {
  const { setId } = route.params || {};
  const { getSetById, setDownloaded, saveWord } = useVocabulary();
  const [search, setSearch] = useState('');
  const set = getSetById(setId);
  const learned = set ? set.words.filter((w) => w.memoryLevel > 0).length : 0;
  const searchResults = useMemo(() => {
    if (!set) return [];
    if (!search) return set.words;
    return set.words.filter((word) =>
      word.word.toLowerCase().includes(search.toLowerCase()) ||
      word.vietnameseMeaning.toLowerCase().includes(search.toLowerCase()) ||
      word.englishMeaning.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, set]);

  if (!set) {
    return (
      <View style={styles.page}>
        <Text style={styles.title}>Bộ từ không tồn tại</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={22} color="#3478F6" />
        </TouchableOpacity>
        <Text style={styles.title}>{set.title}</Text>
      </View>
      <ProgressCard
        learned={learned}
        total={set.totalWords}
        onSkippedPress={() => navigation.navigate('SkippedWords')}
        memoryChartData={buildMemoryChart(set.words)}
        skipCount={set.words.filter((word) => word.isSkipped).length}
      />
      <PrimaryButton title="Học ngay" onPress={() => navigation.navigate('LearningMode', { setIds: [set.id] })} style={styles.flashButton} />
      <SearchBar value={search} onChangeText={setSearch} placeholder="Tìm kiếm bằng từ hoặc nghĩa" />
      <View style={styles.sortRow}>
        <Text style={styles.sortLabel}>Sắp theo: Mới nhất</Text>
      </View>
      {!set.isDownloaded && (
        <View style={styles.overlayCard}>
          <Text style={styles.overlayTitle}>Để học bộ từ này, bạn cần tải về trước</Text>
          <PrimaryButton title="TẢI BỘ TỪ" onPress={() => setDownloaded(set.id)} />
        </View>
      )}
      {searchResults.map((word) => (
        <WordCard
          key={word.id}
          word={word}
          onPlay={() => speakText(word.word)}
          onToggleSave={() => saveWord(set.id, word.id)}
          onPressMore={() => null}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F7F7F7' },
  content: { padding: 16, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  backButton: { marginRight: 12, padding: 8, backgroundColor: '#E8F0FF', borderRadius: 14 },
  title: { fontSize: 22, fontWeight: '800', color: '#141414', flex: 1 },
  flashButton: { marginBottom: 16 },
  sortRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 10 },
  sortLabel: { fontSize: 14, fontWeight: '600', color: '#7d7d7d' },
  overlayCard: { backgroundColor: '#fff3f3', borderRadius: 22, padding: 18, marginVertical: 18, alignItems: 'center' },
  overlayTitle: { color: '#A22025', fontWeight: '700', marginBottom: 12, textAlign: 'center' }
});

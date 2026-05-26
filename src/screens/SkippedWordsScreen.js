import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useVocabulary } from '../context/VocabularyContext';
import WordCard from '../components/WordCard';
import { speakText } from '../utils/speech';
import { getSpeakableEnglish } from '../utils/wordParser';

export default function SkippedWordsScreen({ navigation }) {
  const { getSkippedWords, saveWord } = useVocabulary();
  const words = getSkippedWords();

  return (
    <View style={styles.page}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={22} color="#3478F6" />
        </TouchableOpacity>
        <Text style={styles.title}>Các từ bỏ qua ({words.length})</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {words.length ? words.map((word) => (
          <WordCard
            key={`${word.setId}-${word.id}`}
            word={word}
            onPlay={() => speakText(getSpeakableEnglish(word))}
            onToggleSave={() => saveWord(word.setId, word.id)}
            onPressMore={() => null}
          />
        )) : (
          <View style={styles.emptyCard}>
            <MaterialIcons name="mood" size={32} color="#3478F6" />
            <Text style={styles.emptyTitle}>Chưa có từ nào bị bỏ qua.</Text>
            <Text style={styles.emptyText}>Hãy bắt đầu học và dùng nút Bỏ qua khi cần.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F7F7' },
  headerRow: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#ffffff', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  backButton: { marginRight: 12, padding: 8, backgroundColor: '#E8F0FF', borderRadius: 14 },
  title: { fontSize: 18, fontWeight: '800', color: '#141414' },
  content: { padding: 16, paddingBottom: 32 },
  emptyCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 22, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  emptyTitle: { marginTop: 12, fontSize: 16, fontWeight: '700', color: '#141414' },
  emptyText: { marginTop: 8, color: '#6d6d6d', textAlign: 'center' }
});

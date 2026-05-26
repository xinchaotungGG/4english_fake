import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useVocabulary } from '../context/VocabularyContext';
import PrimaryButton from '../components/PrimaryButton';
import { speakWord } from '../utils/speech';
import { getCleanEnglish } from '../utils/vocabularyUtils';
import { isEnglishAnswerCorrect } from '../utils/answerChecker';

export default function ListeningScreen() {
  const { vocabularySets, recordQuizAttempt, recordReview } = useVocabulary();
  const [currentWord, setCurrentWord] = useState(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const allWords = vocabularySets.flatMap((set) => set.words.map((word) => ({ ...word, setId: set.id })));
    const seed = allWords.find((word) => word.memoryLevel === 0) || allWords[0];
    setCurrentWord(seed || null);
  }, [vocabularySets]);

  function handleListen() {
    if (currentWord) speakWord(currentWord, 'US');
  }

  function handleSubmit() {
    if (!currentWord) return;
    const correctAnswer = getCleanEnglish(currentWord);
    const correct = isEnglishAnswerCorrect(answer, correctAnswer);
    setFeedback(correct ? 'Chính xác! Bạn đã nghe và viết đúng.' : `Sai rồi. Đáp án đúng: ${correctAnswer}`);
    recordReview({
      wordId: currentWord.id,
      setId: currentWord.setId,
      taskType: 'listening_input',
      isCorrect: correct,
      answer,
      correctAnswer
    });
    recordQuizAttempt(currentWord.setId, currentWord.id, correct, true);
    speakWord(currentWord, 'US');
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <Text style={styles.title}>Nghe và viết lại</Text>
        <Text style={styles.subtitle}>Luyện phản xạ nghe tiếng Anh với từ vựng mới.</Text>
      </View>
      {currentWord ? (
        <View style={styles.card}>
          <Text style={styles.question}>Nhấn nút loa để nghe</Text>
          <TouchableOpacity style={styles.playButton} onPress={handleListen}>
            <MaterialIcons name="volume-up" size={32} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.accentRow}>
            <TouchableOpacity style={styles.accentButton} onPress={() => speakWord(currentWord, 'UK')}>
              <MaterialIcons name="volume-up" size={18} color="#3478F6" />
              <Text style={styles.slowText}>UK</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.accentButton} onPress={() => speakWord(currentWord, 'US')}>
              <MaterialIcons name="volume-up" size={18} color="#3478F6" />
              <Text style={styles.slowText}>US</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.slowButton}>
            <MaterialIcons name="directions-run" size={18} color="#3478F6" />
            <Text style={styles.slowText}>Chậm</Text>
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            placeholder="Nhập từ nghe được"
            value={answer}
            onChangeText={setAnswer}
          />
          <TouchableOpacity style={styles.hintButton} onPress={() => setAnswer(getCleanEnglish(currentWord))}>
            <Text style={styles.hintText}>Gợi ý</Text>
          </TouchableOpacity>
          <PrimaryButton title="Nộp đáp án" onPress={handleSubmit} />
          {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Không có từ để luyện nghe ngay.</Text>
          <Text style={styles.emptyText}>Hãy quay lại sau khi đã lưu vài bộ từ.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F7F7F7' },
  content: { padding: 16, paddingBottom: 32 },
  headerCard: { backgroundColor: '#3478F6', borderRadius: 28, padding: 22, marginBottom: 18 },
  title: { color: '#ffffff', fontSize: 24, fontWeight: '800' },
  subtitle: { marginTop: 8, color: '#D7E8FF', lineHeight: 20 },
  card: { backgroundColor: '#ffffff', borderRadius: 24, padding: 20, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  question: { fontSize: 16, fontWeight: '700', marginBottom: 16 },
  playButton: { width: 88, height: 88, borderRadius: 44, backgroundColor: '#FFCB05', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  slowButton: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#EEF4FF', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, marginBottom: 18 },
  slowText: { color: '#3478F6', marginLeft: 8, fontWeight: '700' },
  accentRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  accentButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EEF4FF', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  input: { backgroundColor: '#F2F7FF', borderRadius: 18, padding: 14, marginBottom: 12, fontSize: 15 },
  hintButton: { alignSelf: 'flex-start', marginBottom: 18 },
  hintText: { color: '#3478F6', fontWeight: '700' },
  feedback: { marginTop: 16, color: '#3478F6', fontWeight: '700' },
  emptyCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 22, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#141414' },
  emptyText: { marginTop: 10, fontSize: 14, color: '#7d7d7d', textAlign: 'center' }
});

import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useVocabulary } from '../context/VocabularyContext';
import AnswerModal from '../components/AnswerModal';
import PrimaryButton from '../components/PrimaryButton';
import { isEnglishAnswerCorrect, isVietnameseAnswerCorrect } from '../utils/answerChecker';
import { speakWord, playWrongSound } from '../utils/speech';
import { getCleanEnglish } from '../utils/vocabularyUtils';

const questionTypeLabels = {
  en_to_vi_mcq: 'Chọn nghĩa tiếng Việt đúng',
  vi_to_en_mcq: 'Chọn từ tiếng Anh đúng',
  en_to_vi_input: 'Nhập nghĩa tiếng Việt',
  vi_to_en_input: 'Nhập từ tiếng Anh',
  listening_input: 'Nghe và viết lại'
};

function shuffleArray(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

function makeOptions(correct, pool, key) {
  const choices = shuffleArray(pool.filter((item) => item[key] !== correct));
  return shuffleArray([correct, ...choices.slice(0, 3).map((item) => item[key])]);
}

function createTasksForWord(word, poolWords) {
  const cleanEn = getCleanEnglish(word);
  const cleanPool = poolWords.map(w => ({ ...w, _cleanWord: getCleanEnglish(w) }));
  return [
    {
      id: `${word.id}-en_to_vi_mcq`,
      wordId: word.id,
      setId: word.setId,
      type: 'en_to_vi_mcq',
      question: cleanEn,
      correctAnswer: word.vietnameseMeaning,
      options: makeOptions(word.vietnameseMeaning, poolWords, 'vietnameseMeaning'),
      status: 'pending',
      attempts: 0,
      word
    },
    {
      id: `${word.id}-vi_to_en_mcq`,
      wordId: word.id,
      setId: word.setId,
      type: 'vi_to_en_mcq',
      question: word.vietnameseMeaning,
      correctAnswer: cleanEn,
      options: makeOptions(cleanEn, cleanPool, '_cleanWord'),
      status: 'pending',
      attempts: 0,
      word
    },
    {
      id: `${word.id}-en_to_vi_input`,
      wordId: word.id,
      setId: word.setId,
      type: 'en_to_vi_input',
      question: cleanEn,
      correctAnswer: word.vietnameseMeaning,
      status: 'pending',
      attempts: 0,
      word
    },
    {
      id: `${word.id}-vi_to_en_input`,
      wordId: word.id,
      setId: word.setId,
      type: 'vi_to_en_input',
      question: word.vietnameseMeaning,
      correctAnswer: cleanEn,
      status: 'pending',
      attempts: 0,
      word
    },
    {
      id: `${word.id}-listening_input`,
      wordId: word.id,
      setId: word.setId,
      type: 'listening_input',
      question: 'Nghe và nhập lại từ tiếng Anh',
      correctAnswer: cleanEn,
      status: 'pending',
      attempts: 0,
      word
    }
  ];
}

export default function LearningScreen({ navigation, route }) {
  const { setId, setIds, wordIds } = route.params || {};
  const { getSetById, recordQuizAttempt, recordReview, skipWord } = useVocabulary();
  const [sessionWords, setSessionWords] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [queue, setQueue] = useState([]);
  const [answer, setAnswer] = useState('');
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalCorrect, setModalCorrect] = useState(false);
  const [modalSkipped, setModalSkipped] = useState(false);
  const [modalTask, setModalTask] = useState(null);
  const [textSize, setTextSize] = useState(18);

  useEffect(() => {
    const targetSetIds = setIds || (setId ? [setId] : []);
    const allWords = targetSetIds.flatMap((id) => {
      const set = getSetById(id);
      return set?.words.map((word) => ({ ...word, setId: id })) || [];
    });

    // Use wordIds from LearningModeScreen if provided, otherwise all words
    const selectedWords = wordIds && wordIds.length > 0
      ? allWords.filter((w) => wordIds.includes(w.id))
      : allWords;

    const generatedTasks = selectedWords.flatMap((word) => createTasksForWord(word, allWords));
    const seen = new Set();
    const uniqueTasks = generatedTasks.filter((task) => {
      const key = `${task.wordId}_${task.type}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    setSessionWords(selectedWords);
    setTasks(uniqueTasks);
    setQueue(shuffleArray(uniqueTasks));
    setAnswer('');
    setSelectedAnswer('');
    setModalVisible(false);
    setModalCorrect(false);
    setModalSkipped(false);
    setModalTask(null);
    // Only initialize session when params change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setId, setIds, wordIds]);

  const currentTask = queue[0];
  const currentWord = currentTask?.word;
  const totalTasks = tasks.length;
  const completedTasksCount = tasks.filter((task) => task.status === 'correct').length;
  const totalWords = useMemo(() => new Set(tasks.map((task) => task.wordId)).size, [tasks]);
  const completedWordsCount = useMemo(() => {
    const wordIds = [...new Set(tasks.map((task) => task.wordId))];
    return wordIds.filter((wordId) =>
      tasks
        .filter((task) => task.wordId === wordId)
        .every((task) => task.status === 'correct')
    ).length;
  }, [tasks]);

  if (!currentTask && modalVisible) {
    return (
      <AnswerModal
        visible={modalVisible}
        correct={modalCorrect}
        skipped={modalSkipped}
        word={modalTask?.word}
        selectedAnswer={selectedAnswer}
        onClose={handleNext}
      />
    );
  }

  if (!currentTask) {
    return (
      <View style={styles.emptyPage}>
        <Text style={styles.emptyTitle}>Không có từ nào để học.</Text>
        <PrimaryButton title="Quay lại" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  function finishSession() {
    navigation.replace('Result', {
      learned: completedTasksCount,
      total: totalTasks,
      setIds: setIds || (setId ? [setId] : [])
    });
  }

  function handleSkip() {
    if (!currentTask) return;
    const skippedTask = { ...currentTask, status: 'skipped', attempts: currentTask.attempts + 1 };
    setTasks((prevTasks) => prevTasks.map((task) => (
      task.wordId === skippedTask.wordId && task.status === 'pending'
        ? { ...task, status: 'skipped' }
        : task
    )));
    setQueue(queue.slice(1).filter((task) => task.wordId !== skippedTask.wordId));
    setModalCorrect(false);
    setModalSkipped(true);
    setModalTask(skippedTask);
    setModalVisible(true);
    setSelectedAnswer('');
    setAnswer('');
    skipWord(skippedTask.setId, skippedTask.wordId);
    recordReview({
      wordId: skippedTask.wordId,
      setId: skippedTask.setId,
      taskType: skippedTask.type,
      isCorrect: false,
      isSkipped: true,
      answer: '',
      correctAnswer: skippedTask.correctAnswer
    });
    speakWord(currentWord);
  }

  function checkTypedAnswer(value) {
    if (currentTask.type === 'en_to_vi_input') {
      return isVietnameseAnswerCorrect(value, currentTask.correctAnswer);
    }
    return isEnglishAnswerCorrect(value, currentTask.correctAnswer);
  }

  function proceed(correct, providedAnswer) {
    if (!currentTask) return;
    const submittedAnswer = providedAnswer ?? answer ?? selectedAnswer;
    const updatedTask = {
      ...currentTask,
      status: correct ? 'correct' : 'wrong',
      attempts: currentTask.attempts + 1
    };
    const nextQueue = queue.slice(1);
    if (!correct) {
      nextQueue.push(updatedTask);
    }

    setTasks((prevTasks) => prevTasks.map((task) => (task.id === updatedTask.id ? updatedTask : task)));
    setQueue(nextQueue);
    setModalCorrect(correct);
    setModalSkipped(false);
    setModalTask(updatedTask);
    setModalVisible(true);
    setSelectedAnswer(submittedAnswer);
    setAnswer('');
    recordReview({
      wordId: updatedTask.wordId,
      setId: updatedTask.setId,
      taskType: updatedTask.type,
      isCorrect: correct,
      answer: submittedAnswer,
      correctAnswer: updatedTask.correctAnswer
    });
    const updatedWordTasks = tasks
      .filter((task) => task.wordId === updatedTask.wordId)
      .map((task) => (task.id === updatedTask.id ? updatedTask : task));
    const wordCompleted = correct && updatedWordTasks.every((task) => task.status === 'correct');
    recordQuizAttempt(updatedTask.setId, updatedTask.wordId, correct, wordCompleted);
    if (!correct) {
      playWrongSound();
    }
    speakWord(currentWord);
  }

  function handleNext() {
    setModalVisible(false);
    setAnswer('');
    setSelectedAnswer('');
    if (queue.length === 0) {
      finishSession();
    }
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton}>
          <MaterialIcons name="close" size={22} color="#3478F6" />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Buổi học</Text>
          <Text style={styles.subtitle}>{completedTasksCount}/{totalTasks} bài</Text>
          <Text style={styles.subtitle}>Từ đã hoàn thành: {completedWordsCount}/{totalWords}</Text>
        </View>
        <TouchableOpacity onPress={() => setTextSize(textSize === 18 ? 22 : 18)} style={styles.iconButton}>
          <Text style={styles.fontButton}>Aa</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.progressBarBackground}>
        <View style={[styles.progressBar, { width: `${Math.round(((completedTasksCount) / Math.max(totalTasks, 1)) * 100)}%` }]} />
      </View>
      <View style={styles.card}>
        <Text style={[styles.wordTitle, { fontSize: textSize }]}>{currentTask.question}</Text>
        <Text style={styles.wordMeta}>{currentWord?.cefr} · {currentWord?.type}</Text>
        <Text style={styles.phonetic}>{currentWord?.ukPhonetic} · {currentWord?.usPhonetic}</Text>
        <Text style={styles.question}>{questionTypeLabels[currentTask.type]}</Text>

        {(currentTask.type === 'en_to_vi_mcq' || currentTask.type === 'vi_to_en_mcq') && (
          <>
            {currentTask.options.map((option) => (
              <TouchableOpacity
                key={option}
                style={styles.optionButton}
                onPress={() => {
                  setSelectedAnswer(option);
                  proceed(option === currentTask.correctAnswer, option);
                }}
              >
                <Text style={styles.optionText}>{option}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.skipAction} onPress={handleSkip}>
              <Text style={styles.skipText}>Bỏ qua</Text>
            </TouchableOpacity>
          </>
        )}

        {['en_to_vi_input', 'vi_to_en_input'].includes(currentTask.type) && (
          <>
            <TextInput
              style={styles.input}
              placeholder={currentTask.type === 'en_to_vi_input' ? 'Nhập nghĩa tiếng Việt' : 'Nhập từ tiếng Anh'}
              value={answer}
              onChangeText={setAnswer}
            />
            <TouchableOpacity style={styles.hintButton} onPress={() => setAnswer(currentTask.correctAnswer)}>
              <Text style={styles.hintText}>Gợi ý</Text>
            </TouchableOpacity>
            <PrimaryButton title="Nộp đáp án" onPress={() => proceed(checkTypedAnswer(answer))} />
            <TouchableOpacity style={styles.skipAction} onPress={handleSkip}>
              <Text style={styles.skipText}>Bỏ qua</Text>
            </TouchableOpacity>
          </>
        )}

        {currentTask.type === 'listening_input' && (
          <>
            <Text style={styles.wordPrompt}>Nhấn nút loa để nghe từ tiếng Anh.</Text>
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.iconButton} onPress={() => speakWord(currentWord, 'US')}>
                <MaterialIcons name="volume-up" size={22} color="#3478F6" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.hintButton, styles.listeningHint]} onPress={() => setAnswer(currentTask.correctAnswer)}>
                <Text style={styles.hintText}>Gợi ý</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Nhập từ nghe được"
              value={answer}
              onChangeText={setAnswer}
            />
            <PrimaryButton title="Nộp đáp án" onPress={() => proceed(checkTypedAnswer(answer))} />
            <TouchableOpacity style={styles.skipAction} onPress={handleSkip}>
              <Text style={styles.skipText}>Bỏ qua</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
      <AnswerModal
        visible={modalVisible}
        correct={modalCorrect}
        skipped={modalSkipped}
        word={modalTask?.word || currentWord}
        selectedAnswer={selectedAnswer}
        correctAnswer={modalTask?.correctAnswer}
        onClose={handleNext}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F7F7F7' },
  content: { padding: 16, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  iconButton: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  title: { fontSize: 20, fontWeight: '800', color: '#141414' },
  subtitle: { color: '#7d7d7d', marginTop: 4 },
  fontButton: { color: '#3478F6', fontSize: 18, fontWeight: '700' },
  progressBarBackground: { height: 8, borderRadius: 12, backgroundColor: '#E8F0FF', marginBottom: 18, overflow: 'hidden' },
  progressBar: { height: '100%', backgroundColor: '#FFA726' },
  card: { backgroundColor: '#ffffff', borderRadius: 24, padding: 20, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  wordTitle: { fontWeight: '800', color: '#141414' },
  wordMeta: { marginTop: 10, color: '#3478F6', fontWeight: '700' },
  phonetic: { marginTop: 8, color: '#6d6d6d' },
  question: { marginTop: 18, fontSize: 16, fontWeight: '700', color: '#141414' },
  optionButton: { backgroundColor: '#F2F7FF', borderRadius: 18, paddingVertical: 16, paddingHorizontal: 14, marginTop: 12 },
  optionText: { color: '#141414', fontSize: 15 },
  wordPrompt: { marginTop: 12, color: '#6d6d6d' },
  input: { marginTop: 14, borderWidth: 1, borderColor: '#E1E8F1', borderRadius: 16, padding: 14, backgroundColor: '#F7F8FB' },
  hintButton: { marginTop: 12, alignSelf: 'flex-start' },
  hintText: { color: '#3478F6', fontWeight: '700' },
  flashcard: { backgroundColor: '#F2F7FF', borderRadius: 20, padding: 18, marginTop: 16 },
  flashText: { fontSize: 16, fontWeight: '700', color: '#141414' },
  flashTextSecondary: { marginTop: 8, color: '#6d6d6d' },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 },
  ratingButton: { flex: 1, backgroundColor: '#E8F0FF', borderRadius: 18, paddingVertical: 14, marginHorizontal: 6, alignItems: 'center' },
  ratingText: { color: '#3478F6', fontWeight: '700' },
  skipAction: { marginTop: 14, alignSelf: 'center' },
  skipText: { color: '#A22025', fontWeight: '700' },
  emptyPage: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16 }
});

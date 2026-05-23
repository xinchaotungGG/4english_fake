import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import PrimaryButton from '../components/PrimaryButton';
import { useVocabulary } from '../context/VocabularyContext';

export default function CreateSetScreen({ navigation }) {
  const { createSet, currentUser } = useVocabulary();
  const [title, setTitle] = useState('');
  const [dataInput, setDataInput] = useState('');
  const [termSeparator, setTermSeparator] = useState('tab'); // 'tab', 'comma', 'colon'
  const [itemSeparator, setItemSeparator] = useState('newline'); // 'newline', 'semicolon'
  const [saving, setSaving] = useState(false);

  const parsedWords = useMemo(() => {
    if (!dataInput.trim()) return [];
    
    const itemDelimiter = itemSeparator === 'newline' ? '\n' : ';';
    const termDelimiter = termSeparator === 'tab' ? '\t' : termSeparator === 'comma' ? ',' : ':';
    
    const items = dataInput.split(itemDelimiter);
    return items
      .map(line => {
        const parts = line.split(termDelimiter);
        if (parts.length >= 2) {
          return {
            word: parts[0].trim(),
            meaning: parts[1].trim()
          };
        }
        return null;
      })
      .filter(Boolean);
  }, [dataInput, termSeparator, itemSeparator]);

  async function handleCreate() {
    if (saving) return;
    if (!title.trim() || parsedWords.length === 0) {
      Alert.alert('Thiếu dữ liệu', 'Vui lòng nhập tên bộ từ và dữ liệu từ vựng');
      return;
    }

    const createdAt = Date.now();
    const setId = `custom-${createdAt}`;
    const words = parsedWords.map((item, idx) => ({
      id: `custom-word-${setId}-${idx}`,
      word: item.word,
      english: item.word,
      vietnamese: item.meaning,
      cefr: 'B1',
      type: 'noun',
      ukPhonetic: '/word/',
      usPhonetic: '/word/',
      englishMeaning: item.meaning,
      vietnameseMeaning: item.meaning,
      example: '',
      exampleVi: '',
      isLearned: false,
      memoryLevel: 0,
      totalAttempts: 0,
      correctAttempts: 0,
      wrongAttempts: 0,
      isSaved: false,
      isSkipped: false,
      nextReviewAt: null,
      lastLearnedAt: null,
      lastReviewedAt: null,
      createdAt,
      updatedAt: createdAt
    }));

    const newSet = {
      id: setId,
      name: title.trim(),
      title: title.trim(),
      source: 'Tự tạo',
      category: 'Tự tạo',
      createdAt,
      updatedAt: createdAt,
      totalWords: words.length,
      downloads: 0,
      image: 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2',
      isDownloaded: true,
      words
    };

    console.log('Creating set:', newSet);
    console.log('Current user:', currentUser?.uid);
    setSaving(true);
    try {
      await createSet(newSet);
      navigation.goBack();
    } catch (error) {
      console.error('Failed to save vocabulary set to Firestore:', error);
      Alert.alert(
        'Không thể lưu bộ từ lên cloud',
        'Bộ từ đã được lưu trên thiết bị này. Kiểm tra console để xem lỗi đồng bộ.'
      );
      navigation.goBack();
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={22} color="#3478F6" />
        </TouchableOpacity>
        <Text style={styles.title}>Tạo bộ từ mới</Text>
      </View>
      <View style={styles.formCard}>
        <Text style={styles.label}>Tên bộ từ</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Nhập tên bộ từ" />
        
        <Text style={styles.label}>Nhập dữ liệu</Text>
        <Text style={styles.hint}>Nhập các từ và định nghĩa, mỗi dòng là một cặp từ-định nghĩa</Text>
        <TextInput 
          style={[styles.input, styles.textarea]} 
          value={dataInput} 
          onChangeText={setDataInput} 
          placeholder="above:bên trên&#10;abandon:từ bỏ&#10;ability:khả năng"
          multiline
          numberOfLines={6}
        />

        <Text style={styles.label}>Giữa thuật ngữ và định nghĩa</Text>
        <View style={styles.optionRow}>
          {['tab', 'comma', 'colon'].map(opt => (
            <TouchableOpacity
              key={opt}
              style={[styles.radioOption, termSeparator === opt && styles.radioSelected]}
              onPress={() => setTermSeparator(opt)}
            >
              <View style={[styles.radio, termSeparator === opt && styles.radioChecked]} />
              <Text style={styles.radioLabel}>
                {opt === 'tab' ? 'Tab' : opt === 'comma' ? 'Phẩy' : 'Dấu hai chấm'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Giữa các thẻ</Text>
        <View style={styles.optionRow}>
          {['newline', 'semicolon'].map(opt => (
            <TouchableOpacity
              key={opt}
              style={[styles.radioOption, itemSeparator === opt && styles.radioSelected]}
              onPress={() => setItemSeparator(opt)}
            >
              <View style={[styles.radio, itemSeparator === opt && styles.radioChecked]} />
              <Text style={styles.radioLabel}>
                {opt === 'newline' ? 'Dòng mới' : 'Chấm phẩy'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Xem trước</Text>
        <View style={styles.previewBox}>
          {parsedWords.length > 0 ? (
            parsedWords.slice(0, 5).map((item, idx) => (
              <View key={idx} style={styles.previewItem}>
                <Text style={styles.previewWord}>{item.word}</Text>
                <Text style={styles.previewMeaning}>{item.meaning}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.previewEmpty}>Nhập dữ liệu để xem trước</Text>
          )}
          {parsedWords.length > 5 && (
            <Text style={styles.previewMore}>... và {parsedWords.length - 5} cặp từ khác</Text>
          )}
        </View>

        <PrimaryButton title={saving ? 'Đang lưu...' : 'Tạo bộ từ'} onPress={handleCreate} style={styles.saveButton} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F7F7F7' },
  content: { padding: 16, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  backButton: { marginRight: 12, padding: 8, backgroundColor: '#E8F0FF', borderRadius: 14 },
  title: { fontSize: 22, fontWeight: '800', color: '#141414' },
  formCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 18, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 14, elevation: 3 },
  label: { marginTop: 16, color: '#6d6d6d', fontSize: 14, fontWeight: '600' },
  hint: { fontSize: 12, color: '#9d9d9d', marginTop: 4 },
  input: { marginTop: 10, backgroundColor: '#F2F7FF', borderRadius: 16, padding: 14, fontSize: 15, color: '#141414' },
  textarea: { textAlignVertical: 'top', paddingVertical: 14 },
  optionRow: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap' },
  radioOption: { marginRight: 16, marginTop: 8, flexDirection: 'row', alignItems: 'center' },
  radioSelected: { opacity: 1 },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#9d9d9d', marginRight: 8 },
  radioChecked: { borderColor: '#3478F6', backgroundColor: '#3478F6' },
  radioLabel: { fontSize: 14, color: '#141414' },
  previewBox: { marginTop: 12, backgroundColor: '#F2F7FF', borderRadius: 12, padding: 12, minHeight: 80 },
  previewItem: { marginBottom: 10 },
  previewWord: { fontSize: 14, fontWeight: '700', color: '#141414' },
  previewMeaning: { fontSize: 13, color: '#7d7d7d' },
  previewEmpty: { textAlign: 'center', color: '#9d9d9d', fontSize: 13 },
  previewMore: { textAlign: 'center', color: '#3478F6', fontSize: 12, marginTop: 8 },
  saveButton: { marginTop: 24 }
});

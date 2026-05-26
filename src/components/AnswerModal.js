import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getCleanEnglish } from '../utils/vocabularyUtils';
import { speakWord } from '../utils/speech';

export default function AnswerModal({ visible, correct, skipped = false, word = {}, selectedAnswer, onClose }) {
  const english = getCleanEnglish(word);
  const partOfSpeech = word.partOfSpeech || word.type || '';
  const vietnamese = word.vietnameseMeaning || word.vietnamese || '';
  const backgroundColor = correct ? '#D5F5E3' : skipped ? '#FFF2D5' : '#FADBD8';
  const statusColor = correct ? '#0D702C' : skipped ? '#A76500' : '#A22025';
  const status = correct ? 'Chính xác' : skipped ? 'Bỏ qua' : 'Sai rồi';

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={[styles.modal, { backgroundColor }]}>
          <Text style={[styles.status, { color: statusColor }]}>{status}</Text>
          <View style={styles.body}>
            {!correct && !skipped && (
              <View style={styles.feedbackRow}>
                <Text style={styles.feedbackLabel}>Bạn trả lời</Text>
                <Text style={styles.feedbackValue}>{selectedAnswer || '-'}</Text>
              </View>
            )}
            <View style={styles.feedbackRow}>
              <Text style={styles.feedbackLabel}>Đáp án đúng</Text>
              <Text style={styles.feedbackValue}>{english}</Text>
            </View>
            {partOfSpeech ? <Text style={styles.detail}>Loại từ: {partOfSpeech}</Text> : null}
            {vietnamese ? <Text style={styles.detail}>Nghĩa: {vietnamese}</Text> : null}
            {(word.ukPhonetic || word.phoneticUK || word.usPhonetic || word.phoneticUS) ? (
              <Text style={styles.phonetic}>
                UK {word.ukPhonetic || word.phoneticUK || ''}  US {word.usPhonetic || word.phoneticUS || ''}
              </Text>
            ) : null}
            <View style={styles.speechActions}>
              <TouchableOpacity style={styles.speechButton} onPress={() => speakWord(word, 'UK')}>
                <MaterialIcons name="volume-up" size={18} color="#3478F6" />
                <Text style={styles.speechText}>UK</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.speechButton} onPress={() => speakWord(word, 'US')}>
                <MaterialIcons name="volume-up" size={18} color="#3478F6" />
                <Text style={styles.speechText}>US</Text>
              </TouchableOpacity>
            </View>
          </View>
          <TouchableOpacity style={styles.button} onPress={onClose}>
            <Text style={styles.buttonText}>TIẾP TỤC</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modal: { width: '100%', borderRadius: 24, padding: 20, shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 18, elevation: 6 },
  status: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  body: { marginBottom: 18 },
  feedbackRow: { marginBottom: 10 },
  feedbackLabel: { fontSize: 13, color: '#555' },
  feedbackValue: { fontSize: 18, fontWeight: '700', marginTop: 4, color: '#141414' },
  detail: { marginTop: 8, color: '#141414', fontWeight: '600' },
  phonetic: { color: '#666', marginTop: 10 },
  speechActions: { flexDirection: 'row', marginTop: 14, gap: 10 },
  speechButton: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14 },
  speechText: { color: '#3478F6', fontWeight: '700' },
  button: { backgroundColor: '#3478F6', borderRadius: 18, paddingVertical: 14, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' }
});

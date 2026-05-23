import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function AnswerModal({ visible, correct, word, selectedAnswer, correctAnswer, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={[styles.modal, { backgroundColor: correct ? '#D5F5E3' : '#FADBD8' }]}> 
          <Text style={[styles.status, { color: correct ? '#0D702C' : '#A22025' }]}> {correct ? '😃 Chính xác' : '😢 Sai rồi'} </Text>
          <View style={styles.body}>
            {!correct && (
              <View style={styles.feedbackRow}>
                <Text style={styles.feedbackLabel}>Bạn trả lời</Text>
                <Text style={styles.feedbackValue}>{selectedAnswer}</Text>
              </View>
            )}
            <View style={styles.feedbackRow}>
              <Text style={styles.feedbackLabel}>{correct ? 'Đáp án' : 'Đáp án đúng'}</Text>
              <Text style={styles.feedbackValue}>{correctAnswer}</Text>
            </View>
            <Text style={styles.wordInfo}>{word.cefr} · {word.type}</Text>
            <Text style={styles.phonetic}>UK {word.ukPhonetic} · US {word.usPhonetic}</Text>
            <Text style={styles.description}>{word.englishMeaning}</Text>
            <Text style={styles.descriptionVi}>{word.vietnameseMeaning}</Text>
            {!!word.example && !word.example.startsWith('Example with') && (
              <Text style={styles.example}>{word.example}</Text>
            )}
            {!!word.exampleVi && !word.exampleVi.startsWith('Ví dụ với') && (
              <Text style={styles.exampleVi}>{word.exampleVi}</Text>
            )}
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modal: {
    width: '100%',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 6
  },
  status: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12
  },
  body: {
    marginBottom: 18
  },
  feedbackRow: {
    marginBottom: 10
  },
  feedbackLabel: {
    fontSize: 13,
    color: '#555'
  },
  feedbackValue: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4
  },
  wordInfo: {
    marginTop: 10,
    fontSize: 14,
    color: '#333',
    fontWeight: '600'
  },
  phonetic: {
    color: '#666',
    marginTop: 4
  },
  description: {
    marginTop: 12,
    color: '#141414'
  },
  descriptionVi: {
    marginTop: 4,
    color: '#141414',
    fontWeight: '600'
  },
  example: {
    marginTop: 12,
    color: '#555'
  },
  exampleVi: {
    marginTop: 4,
    color: '#555',
    fontStyle: 'italic'
  },
  button: {
    backgroundColor: '#3478F6',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center'
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700'
  }
});

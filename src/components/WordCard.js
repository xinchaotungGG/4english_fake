import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function WordCard({ word, onPlay, onToggleSave, onPressMore }) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.word}>{word.word}</Text>
          <View style={styles.tagRow}>
            <Text style={styles.tag}>{word.cefr}</Text>
            <Text style={styles.tag}>{word.type}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={onPlay} style={styles.iconButton}>
          <MaterialIcons name="volume-up" size={20} color="#3478F6" />
        </TouchableOpacity>
      </View>
      <Text style={styles.phonetic}>{word.ukPhonetic} · {word.usPhonetic}</Text>
      <Text style={styles.meaning}>{word.vietnameseMeaning}</Text>
      <View style={styles.footerRow}>
        <TouchableOpacity onPress={onToggleSave} style={styles.iconButtonSmall}>
          <MaterialIcons name={word.isSaved ? 'star' : 'star-border'} size={20} color={word.isSaved ? '#FFA726' : '#7d7d7d'} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onPressMore} style={styles.moreButton}>
          <MaterialIcons name="more-vert" size={20} color="#7d7d7d" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  titleBlock: {
    flex: 1,
    paddingRight: 10
  },
  word: {
    fontSize: 18,
    fontWeight: '700',
    color: '#141414'
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8
  },
  tag: {
    color: '#3478F6',
    fontSize: 12,
    backgroundColor: '#E8F0FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    marginRight: 8,
    marginTop: 8
  },
  iconButton: {
    padding: 8,
    backgroundColor: '#EEF4FF',
    borderRadius: 16
  },
  iconButtonSmall: {
    padding: 8,
    borderRadius: 14,
    backgroundColor: '#F3F7FF'
  },
  moreButton: {
    padding: 8,
    borderRadius: 14,
    backgroundColor: '#F3F7FF'
  },
  phonetic: {
    color: '#6d6d6d',
    marginTop: 10
  },
  meaning: {
    marginTop: 8,
    color: '#141414',
    fontWeight: '500'
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14
  }
});

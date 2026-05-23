import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function ReadingScreen() {
  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.title}>Luyện đọc</Text>
        <Text style={styles.subtitle}>Phần này sẽ được cập nhật với bài đọc và câu hỏi trong phiên bản tiếp theo.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F7F7', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { width: '100%', backgroundColor: '#ffffff', borderRadius: 28, padding: 26, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 12, elevation: 4 },
  title: { fontSize: 24, fontWeight: '800', color: '#141414', marginBottom: 12 },
  subtitle: { color: '#6d6d6d', lineHeight: 22 }
});

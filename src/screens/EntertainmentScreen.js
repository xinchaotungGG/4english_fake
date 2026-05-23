import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function EntertainmentScreen() {
  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.title}>Giải trí</Text>
        <Text style={styles.subtitle}>Tính năng đang được hoàn thiện. Hãy quay lại sau để kiểm tra trò chơi từ vựng!</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F7F7', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { width: '100%', backgroundColor: '#ffffff', borderRadius: 28, padding: 26, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 12, elevation: 4 },
  title: { fontSize: 24, fontWeight: '800', color: '#141414', marginBottom: 12 },
  subtitle: { color: '#6d6d6d', lineHeight: 22 }
});

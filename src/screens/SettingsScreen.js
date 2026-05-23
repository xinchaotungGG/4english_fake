import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useVocabulary } from '../context/VocabularyContext';

function confirmDialog(message) {
  if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
    return window.confirm(message);
  }
  return null;
}

export default function SettingsScreen() {
  const { clearAllSets, vocabularySets } = useVocabulary();

  const handleClearAll = async () => {
    const message = `Bạn sắp xóa ${vocabularySets.length} bộ từ. Hành động này không thể hoàn tác.`;
    const confirmed = confirmDialog(message);
    if (confirmed === true) {
      await clearAllSets();
      Alert.alert('Thành công', 'Đã xóa tất cả dữ liệu');
      return;
    }
    if (confirmed === false) return;

    Alert.alert(
      'Xóa tất cả dữ liệu',
      message,
      [
        { text: 'Hủy', onPress: () => {}, style: 'cancel' },
        {
          text: 'Xóa',
          onPress: async () => {
            await clearAllSets();
            Alert.alert('Thành công', 'Đã xóa tất cả dữ liệu');
          },
          style: 'destructive'
        }
      ]
    );
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Cài đặt</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Dữ liệu</Text>
        <TouchableOpacity style={styles.card}>
          <View style={styles.cardContent}>
            <MaterialIcons name="storage" size={24} color="#3478F6" />
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>Tổng bộ từ</Text>
              <Text style={styles.cardValue}>{vocabularySets.length} bộ từ</Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.card, styles.cardDanger]} onPress={handleClearAll}>
          <View style={styles.cardContent}>
            <MaterialIcons name="delete-sweep" size={24} color="#E74C3C" />
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>Xóa tất cả dữ liệu</Text>
              <Text style={styles.cardValue}>Xóa tất cả bộ từ</Text>
            </View>
          </View>
          <MaterialIcons name="chevron-right" size={24} color="#E74C3C" />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Thông tin</Text>
        <View style={styles.card}>
          <Text style={styles.infoLabel}>Phiên bản</Text>
          <Text style={styles.infoValue}>1.0.0</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F7F7F7' },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '800', color: '#141414', marginBottom: 24 },
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#6d6d6d', marginBottom: 12, textTransform: 'uppercase' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2
  },
  cardDanger: { backgroundColor: '#FEF5F5' },
  cardContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  cardText: { marginLeft: 14, flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#141414' },
  cardValue: { fontSize: 13, color: '#7d7d7d', marginTop: 4 },
  infoLabel: { fontSize: 14, color: '#6d6d6d', fontWeight: '600' },
  infoValue: { fontSize: 16, color: '#141414', fontWeight: '700', marginTop: 8 }
});

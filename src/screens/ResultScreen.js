import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { useVocabulary } from '../context/VocabularyContext';

export default function ResultScreen({ navigation, route }) {
  const { learned, setId, total } = route.params || {};
  const { getSetById } = useVocabulary();
  const set = getSetById(setId);
  const totalWords = total ?? (set ? set.totalWords : learned || 0);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.card}> 
        <Text style={styles.title}>Chúc mừng!</Text>
        <Text style={styles.subtitle}>Bạn hãy tiếp tục học để giỏi hơn nữa nhé!!!</Text>
        <View style={styles.statsBox}>
          <Text style={styles.statCount}>{learned} từ</Text>
          <Text style={styles.statLabel}>Đã học trong phiên</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Đã học {learned}/{totalWords}</Text>
          <View style={styles.progressCircle}>
            <Text style={styles.progressText}>{Math.round((learned / totalWords) * 100) || 0}%</Text>
          </View>
        </View>
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>Bạn có thể bị quên các từ đã học do không bật thông báo nhắc lại của 4English</Text>
        </View>
      </View>
      <PrimaryButton title="ĐÓNG" onPress={() => navigation.popToTop()} style={styles.doneButton} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F7F7F7' },
  content: { padding: 16, paddingBottom: 32 },
  card: { borderRadius: 28, backgroundColor: '#ffffff', padding: 22, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 14, elevation: 4 },
  title: { fontSize: 28, fontWeight: '800', color: '#141414', marginBottom: 10 },
  subtitle: { color: '#7d7d7d', lineHeight: 22, marginBottom: 24 },
  statsBox: { backgroundColor: '#E8F0FF', padding: 18, borderRadius: 22, marginBottom: 20, alignItems: 'center' },
  statCount: { fontSize: 32, fontWeight: '800', color: '#3478F6' },
  statLabel: { marginTop: 6, color: '#5a5a5a' },
  summaryCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFF4E6', borderRadius: 22, padding: 18, marginBottom: 20 },
  summaryTitle: { fontSize: 16, fontWeight: '700', color: '#C36A00' },
  progressCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#FFECB3', alignItems: 'center', justifyContent: 'center' },
  progressText: { fontSize: 18, fontWeight: '800', color: '#C36A00' },
  warningBanner: { backgroundColor: '#FDECEA', borderRadius: 20, padding: 16 },
  warningText: { color: '#A22025', fontWeight: '600' },
  doneButton: { marginTop: 20 }
});

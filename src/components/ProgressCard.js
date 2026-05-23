import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import MemoryChart from './MemoryChart';

export default function ProgressCard({ learned, total, onSkippedPress, memoryChartData, skipCount }) {
  const progress = total ? Math.floor((learned / total) * 100) : 0;
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.label}>Đã học</Text>
          <Text style={styles.count}>{learned}/{total}</Text>
        </View>
        <View style={styles.circleWrapper}>
          <View style={[styles.circle, { borderColor: progress ? '#FFA726' : '#e6e6e6' }]}>
            <Text style={styles.circleText}>{progress}%</Text>
          </View>
        </View>
      </View>
      <MemoryChart data={memoryChartData} />
      <TouchableOpacity style={styles.skipButton} onPress={onSkippedPress}>
        <Text style={styles.skipLabel}>Các từ bỏ qua ({skipCount})</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    backgroundColor: '#ffffff',
    padding: 18,
    marginVertical: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  label: {
    color: '#7d7d7d',
    fontSize: 14
  },
  count: {
    fontSize: 28,
    fontWeight: '700',
    color: '#141414',
    marginTop: 6
  },
  circleWrapper: {
    width: 78,
    height: 78,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center'
  },
  circle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  circleText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#141414'
  },
  skipButton: {
    marginTop: 16,
    backgroundColor: '#F2F7FF',
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center'
  },
  skipLabel: {
    color: '#3478F6',
    fontWeight: '700'
  }
});

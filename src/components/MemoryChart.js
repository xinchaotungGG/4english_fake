import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const labels = ['1', '2', '3', '4', '5', 'Nhớ sâu'];

export default function MemoryChart({ data }) {
  return (
    <View style={styles.container}>
      {labels.map((label, index) => {
        const item = data && data[index] ? data[index] : { count: 0 };
        return (
          <View style={styles.column} key={label}>
            <View style={[styles.bar, { height: Math.max(16, item.count * 12), backgroundColor: item.count ? '#FF8A00' : '#F0F0F0' }]} />
            <Text style={styles.level}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 10,
    paddingHorizontal: 4
  },
  column: {
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 2
  },
  bar: {
    width: 18,
    borderRadius: 10,
    marginBottom: 8
  },
  level: {
    fontSize: 11,
    color: '#7d7d7d',
    textAlign: 'center'
  }
});

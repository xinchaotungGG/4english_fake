import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function SearchBar({ value, onChangeText, placeholder = 'Tìm kiếm' }) {
  return (
    <View style={styles.container}>
      <MaterialIcons name="search" size={20} color="#8a8a8a" />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor="#8a8a8a"
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f2f4f8',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginVertical: 10
  },
  input: {
    flex: 1,
    marginLeft: 8,
    fontSize: 15,
    color: '#141414'
  }
});

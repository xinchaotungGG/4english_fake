import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function Header({ title, subtitle, onBack, onInfo, actionIcon, onAction }) {
  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {onBack ? (
          <TouchableOpacity style={styles.iconButton} onPress={onBack}>
            <MaterialIcons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
        ) : (
          <View style={styles.iconPlaceholder} />
        )}
        <View style={styles.textBlock}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      <View style={styles.right}>
        {onInfo ? (
          <TouchableOpacity onPress={onInfo} style={styles.infoButton}>
            <MaterialIcons name="info" size={20} color="#3478F6" />
          </TouchableOpacity>
        ) : null}
        {actionIcon ? (
          <TouchableOpacity onPress={onAction} style={styles.iconButtonActive}>
            {actionIcon}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    padding: 18,
    backgroundColor: '#3478F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  left: { flexDirection: 'row', alignItems: 'center' },
  textBlock: { marginLeft: 10 },
  title: { color: '#ffffff', fontSize: 22, fontWeight: '700' },
  subtitle: { color: '#D7E8FF', fontSize: 13, marginTop: 2 },
  iconButton: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.15)' },
  iconButtonActive: { padding: 8, borderRadius: 12, backgroundColor: '#ffffff' },
  infoButton: { marginRight: 8, padding: 8, borderRadius: 14, backgroundColor: '#ffffff' },
  right: { flexDirection: 'row', alignItems: 'center' },
  iconPlaceholder: { width: 40 }
});

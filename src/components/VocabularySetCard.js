import React from 'react';
import { View, Text, ImageBackground, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function VocabularySetCard({ set, onPress }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <ImageBackground source={{ uri: set.image }} style={styles.image} imageStyle={styles.imageStyle}>
        <View style={styles.overlay} />
        <View style={styles.infoTop}>
          <Text style={styles.category}>{set.category}</Text>
        </View>
        <View style={styles.infoBottom}>
          <Text style={styles.title}>{set.title}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.meta}>{set.totalWords} từ</Text>
            <View style={styles.downloadRow}>
              <MaterialIcons name="download" size={14} color="#ffffff" />
              <Text style={[styles.meta, styles.downloadIconSpacing]}>{set.downloads.toLocaleString()}</Text>
            </View>
          </View>
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 22,
    overflow: 'hidden',
    marginBottom: 14,
    height: 150
  },
  image: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 16
  },
  imageStyle: {
    borderRadius: 22
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: 22
  },
  infoTop: {
    zIndex: 1
  },
  category: {
    color: '#ffffff',
    fontWeight: '700'
  },
  infoBottom: {
    zIndex: 1
  },
  title: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  meta: {
    color: '#ffffff',
    fontSize: 13
  },
  downloadRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  downloadIconSpacing: {
    marginLeft: 6
  }
});

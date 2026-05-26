import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialIcons, FontAwesome5, Entypo } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import VocabularySetsScreen from '../screens/VocabularySetsScreen';
import VocabularySetDetailScreen from '../screens/VocabularySetDetailScreen';
import LearningScreen from '../screens/LearningScreen';
import SkippedWordsScreen from '../screens/SkippedWordsScreen';
import ResultScreen from '../screens/ResultScreen';
import CreateSetScreen from '../screens/CreateSetScreen';
import LearningModeScreen from '../screens/LearningModeScreen';
import ReadingScreen from '../screens/ReadingScreen';
import ListeningScreen from '../screens/ListeningScreen';
import EntertainmentScreen from '../screens/EntertainmentScreen';
import SettingsScreen from '../screens/SettingsScreen';

const BottomTab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function VocabularyStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="VocabularyMain" component={VocabularySetsScreen} />
      <Stack.Screen name="VocabularySets" component={VocabularySetsScreen} />
      <Stack.Screen name="VocabularySetDetail" component={VocabularySetDetailScreen} />
      <Stack.Screen name="LearningMode" component={LearningModeScreen} />
      <Stack.Screen name="Learning" component={LearningScreen} />
      <Stack.Screen name="SkippedWords" component={SkippedWordsScreen} />
      <Stack.Screen name="Result" component={ResultScreen} />
      <Stack.Screen name="CreateSet" component={CreateSetScreen} />
    </Stack.Navigator>
  );
}

export default function BottomTabs() {
  return (
    <BottomTab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: { backgroundColor: '#ffffff', borderTopColor: '#e8e8e8' },
        tabBarActiveTintColor: '#3478F6',
        tabBarInactiveTintColor: '#8a8a8a',
        tabBarLabelStyle: { fontSize: 12, paddingBottom: 2 }
      })}
    >
      <BottomTab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Trang chủ',
          tabBarIcon: ({ color }) => <MaterialIcons name="home" size={22} color={color} />
        }}
      />
      <BottomTab.Screen
        name="Vocabulary"
        component={VocabularyStack}
        listeners={({ navigation }) => ({
          tabPress: (event) => {
            event.preventDefault();
            navigation.navigate('Vocabulary', { screen: 'VocabularyMain' });
          }
        })}
        options={{
          title: 'Từ Vựng',
          tabBarIcon: ({ color }) => <FontAwesome5 name="book-reader" size={20} color={color} />
        }}
      />
      <BottomTab.Screen
        name="Reading"
        component={ReadingScreen}
        options={{
          title: 'Luyện đọc',
          tabBarIcon: ({ color }) => <Entypo name="open-book" size={20} color={color} />
        }}
      />
      <BottomTab.Screen
        name="Listening"
        component={ListeningScreen}
        options={{
          title: 'Luyện nghe',
          tabBarIcon: ({ color }) => <MaterialIcons name="headset" size={22} color={color} />
        }}
      />
      <BottomTab.Screen
        name="Entertainment"
        component={EntertainmentScreen}
        options={{
          title: 'Giải trí',
          tabBarIcon: ({ color }) => <MaterialIcons name="emoji-emotions" size={22} color={color} />
        }}
      />
      <BottomTab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          title: 'Cài đặt',
          tabBarIcon: ({ color }) => <MaterialIcons name="settings" size={22} color={color} />
        }}
      />
    </BottomTab.Navigator>
  );
}

import { Platform } from 'react-native';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCnV_TZJCNUyUUXZ3jyZ_zLQZW6uZF6Gv4',
  authDomain: 'english-fake.firebaseapp.com',
  projectId: 'english-fake',
  storageBucket: 'english-fake.firebasestorage.app',
  messagingSenderId: '375628300151',
  appId: '1:375628300151:web:8460a7f6f288b76038eb72'
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

// IndexedDB-backed persistence is available in the web build. React Native
// continues to use the app's AsyncStorage cache managed by VocabularyContext.
export const db = initializeFirestore(
  app,
  Platform.OS === 'web'
    ? {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager()
        })
      }
    : {}
);

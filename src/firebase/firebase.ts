import { initializeApp } from 'firebase/app';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyA1M1iQ1olkojMYkGDO-ZDM8akfwIp2QCQ",
  authDomain: "aquiz26.firebaseapp.com",
  projectId: "aquiz26",
  storageBucket: "aquiz26.firebasestorage.app",
  messagingSenderId: "936179630082",
  appId: "1:936179630082:web:42c03aa1d14a289a07271b"
};

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
  experimentalAutoDetectLongPolling: true,
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
});
export const auth = getAuth(app);

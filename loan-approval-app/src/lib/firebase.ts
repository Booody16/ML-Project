import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  projectId: "lawyer-web-galal",
  appId: "1:952816460150:web:402bdd6c35f8e39a5c9a57",
  storageBucket: "lawyer-web-galal.firebasestorage.app",
  apiKey: "AIzaSyDYMRJVmussXOfY4qYGkVZaUlrvo30fKB4",
  authDomain: "lawyer-web-galal.firebaseapp.com",
  messagingSenderId: "952816460150",
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

export { app, db, auth, storage };

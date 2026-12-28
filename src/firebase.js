import { initializeApp } from "firebase/app";

import {
  getAuth,
  setPersistence,
  browserLocalPersistence
} from "firebase/auth";

import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDy73L0YeUuWdVxCJSAdABzlvS9wJEaIOM",
  authDomain: "hamari-gym.firebaseapp.com",
  projectId: "hamari-gym",
  storageBucket: "hamari-gym.firebasestorage.app",
  messagingSenderId: "225563302532",
  appId: "1:225563302532:web:aaa1cad292a642c5e080d1",
  measurementId: "G-3E4T97RP9V"
};

const firebaseApp = initializeApp(firebaseConfig);

export const auth = getAuth(firebaseApp);

export const db = getFirestore(firebaseApp);

export const authReady = setPersistence(
  auth,
  browserLocalPersistence
);

export default firebaseApp;
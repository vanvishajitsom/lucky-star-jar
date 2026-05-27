import { initializeApp } from "firebase/app";

import {
  getAuth,
  GoogleAuthProvider
} from "firebase/auth";

import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAQMXaQIsD_BRGvrADg0jU2juZ-RBs9COY",
  authDomain: "lucky-star-jar-25aa9.firebaseapp.com",
  projectId: "lucky-star-jar-25aa9",
  storageBucket: "lucky-star-jar-25aa9.firebasestorage.app",
  messagingSenderId: "819360186653",
  appId: "1:819360186653:web:1c29b99f8d9d93ff3421f4",
  measurementId: "G-QC0MZPW56H"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const provider =
  new GoogleAuthProvider();

export const db = getFirestore(app);
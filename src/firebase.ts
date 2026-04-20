// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCivZqmHw1a7IDkRoR9i9-6ktXARrf7JlI",
  authDomain: "college-dashboard-f7142.firebaseapp.com",
  projectId: "college-dashboard-f7142",
  storageBucket: "college-dashboard-f7142.firebasestorage.app",
  messagingSenderId: "459775010739",
  appId: "1:459775010739:web:6b8cc103469c5a6c388dc6",
  measurementId: "G-856SQBP7P8"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db, analytics };

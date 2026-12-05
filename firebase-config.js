// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCeM1nYYJtsuSj9zh8_LhHH5tuFQCYwuJ4",
  authDomain: "tucsonians-book-club.firebaseapp.com",
  projectId: "tucsonians-book-club",
  storageBucket: "tucsonians-book-club.firebasestorage.app",
  messagingSenderId: "186044627134",
  appId: "1:186044627134:web:4042959406be96ddc7c6ef",
  measurementId: "G-EM1PDF8M71"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

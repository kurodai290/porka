// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBe2h7MOymvd_tW-ixy6ywhPGRRKaUFYh0",
  authDomain: "porka-4e7d7.firebaseapp.com",
  databaseURL: "https://porka-4e7d7-default-rtdb.firebaseio.com",
  projectId: "porka-4e7d7",
  storageBucket: "porka-4e7d7.firebasestorage.app",
  messagingSenderId: "935287075185",
  appId: "1:935287075185:web:bd02b48c700447cdc146d0",
  measurementId: "G-RQ77B4WHNC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

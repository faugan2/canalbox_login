const firebase = require("@firebase/app-compat");
require("@firebase/auth-compat");
require("@firebase/firestore-compat");
require("@firebase/storage-compat");
require("@firebase/functions-compat");

const firebaseConfig = {
  apiKey: "AIzaSyAekrEWY-VDyonIkhv3XwIBE6PIKNvhoNw",
  authDomain: "smart-prosperity.firebaseapp.com",
  projectId: "smart-prosperity",
  storageBucket: "smart-prosperity.firebasestorage.app",
  messagingSenderId: "78994590066",
  appId: "1:78994590066:web:b3a3ec87a79d634004f5eb",
  measurementId: "G-GSBZMZC7FT"
};

let app;

if(firebase.apps.length === 0) {
  app = firebase.initializeApp(firebaseConfig);
} else {
  app = firebase.app();
}

const auth = app.auth();
const db = app.firestore();
const storage = app.storage();
const functions = app.functions();

module.exports = { auth, db, storage, firebase, functions };





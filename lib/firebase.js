import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCukaE_15pJyvT-1RUxu5kel3PS2_ObYDw",
  authDomain: "survey-anxiety.firebaseapp.com",
  projectId: "survey-anxiety",
  storageBucket: "survey-anxiety.firebasestorage.app",
  messagingSenderId: "1055588423465",
  appId: "1:1055588423465:web:64602fd0455c6859408938"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export async function saveResponse(answers, scores) {
  try {
    await addDoc(collection(db, "responses"), { answers, scores, ts: Date.now() });
  } catch (e) { console.error("Save error:", e); }
}

export async function loadAllResponses() {
  try {
    const snapshot = await getDocs(collection(db, "responses"));
    return snapshot.docs.map(d => d.data());
  } catch (e) { console.error("Load error:", e); return []; }
}
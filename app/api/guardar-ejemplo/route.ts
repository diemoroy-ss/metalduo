import { NextRequest, NextResponse } from 'next/server';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { solicitudOriginal, cotizacionCorregida, categoria } = body;

    if (!solicitudOriginal || !cotizacionCorregida) {
      return NextResponse.json({ error: 'Faltan datos para registrar el ejemplo' }, { status: 400 });
    }

    // Insertar en la base de datos de aprendizaje
    const docRef = await addDoc(collection(db, 'ejemplos_aprendizaje'), {
      solicitudOriginal, // La descripción original o el input del cliente
      cotizacionCorregida, // El desglose final y exacto editado/aprobado por el taller
      categoria: categoria || 'general', // ej: 'bandeja', 'soldadura', 'reja'
      fechaCreacion: serverTimestamp(),
    });

    return NextResponse.json({ success: true, docId: docRef.id });
  } catch (err: unknown) {
    console.error('Error guardando ejemplo de aprendizaje:', err);
    const message = err instanceof Error ? err.message : 'Error desconocido';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

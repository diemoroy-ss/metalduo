import { NextResponse } from 'next/server';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { nombre, email, telefono, empresa, rut, mensaje, cotizacion, historial, imagenUrl } = body;

    if (!nombre || !email) {
      return NextResponse.json({ error: 'Faltan campos obligatorios' }, { status: 400 });
    }

    // Reference to the 'cotizaciones' collection
    const cotizacionesRef = collection(db, 'cotizaciones');

    // Add a new document using the structure expected by the admin panel
    const docRef = await addDoc(cotizacionesRef, {
      cliente: {
        nombre,
        email,
        telefono: telefono || '',
        empresa: empresa || '',
        rut: rut || '',
      },
      proyecto: {
        descripcion: mensaje || '',
        imagenUrl: imagenUrl || null,
      },
      cotizacionEstimada: cotizacion,
      historialConversacion: historial || [],
      fechaCreacion: serverTimestamp(),
      estado: 'nuevo',
    });

    return NextResponse.json({ success: true, id: docRef.id });
  } catch (error: any) {
    console.error('Error al guardar la cotización:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor', details: error.message },
      { status: 500 }
    );
  }
}

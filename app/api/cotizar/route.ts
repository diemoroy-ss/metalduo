import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';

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

// Valores de fallback por si no hay precios en Firestore
const DEFAULT_PRECIOS = {
  procesos: {
    corte_plasma_lineal: 1000,
    guillotina_lineal: 700,
    plegado_lineal: 1800,
    pintura_m2: 6000,
    pintura_minimo: 15000,
    soldadura_mig_hora: 18000,
    soldadura_tig_hora: 25000
  },
  materiales: [
    { id: 'fierro', nombre: 'Fierro / Acero Carbono', precioKg: 1200 },
    { id: 'acero_inox', nombre: 'Acero Inoxidable', precioKg: 3800 },
    { id: 'aluminio', nombre: 'Aluminio', precioKg: 4500 }
  ]
};

async function getPreciosConfig() {
  try {
    const docRef = doc(db, 'configuracion', 'precios');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data();
    } else {
      return DEFAULT_PRECIOS;
    }
  } catch (error) {
    console.error('Error cargando precios de Firestore:', error);
    return DEFAULT_PRECIOS;
  }
}

// Cargar ejemplos de aprendizaje para Few-Shot learning
async function getEjemplosAprendizaje() {
  try {
    const { getDocs, query, collection, limit, orderBy } = await import('firebase/firestore');
    const q = query(collection(db, 'ejemplos_aprendizaje'), orderBy('fechaCreacion', 'desc'), limit(3));
    const querySnapshot = await getDocs(q);
    const list: { solicitudOriginal: string; cotizacionCorregida: string }[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      list.push({
        solicitudOriginal: data.solicitudOriginal || '',
        cotizacionCorregida: data.cotizacionCorregida || ''
      });
    });
    return list;
  } catch (err) {
    console.error('Error cargando ejemplos de aprendizaje:', err);
    return [];
  }
}

function generateTechnicalDrawingBase64(largo: number, ancho: number, espesor: number, material: string) {
  const maxWidth = 300;
  const maxHeight = 300;
  const safeLargo = largo > 0 ? largo : 100;
  const safeAncho = ancho > 0 ? ancho : 100;
  const maxDim = Math.max(safeLargo, safeAncho);
  
  let scale = 1;
  if (maxDim > 0) {
    scale = Math.min(maxWidth / safeLargo, maxHeight / safeAncho);
  }
  
  const rectW = safeLargo * scale;
  const rectH = safeAncho * scale;
  
  const svgWidth = rectW + 100;
  const svgHeight = rectH + 100;
  
  let fill = '#cbd5e1'; 
  if (material.toLowerCase().includes('inox')) fill = '#e2e8f0';
  if (material.toLowerCase().includes('aluminio')) fill = '#f8fafc';
  
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" style="background: white; border-radius: 8px; margin: 16px 0; border: 1px solid #e2e8f0;">
    <!-- Box -->
    <rect x="50" y="50" width="${rectW}" height="${rectH}" fill="${fill}" stroke="#334155" stroke-width="2"/>
    
    <!-- Largo (top dimension) -->
    <line x1="50" y1="30" x2="${50 + rectW}" y2="30" stroke="#0f172a" stroke-width="1" marker-start="url(#arrow)" marker-end="url(#arrow)"/>
    <text x="${50 + rectW/2}" y="20" font-family="Arial" font-size="12" fill="#0f172a" text-anchor="middle">${safeLargo} mm</text>
    <line x1="50" y1="25" x2="50" y2="45" stroke="#0f172a" stroke-width="1"/>
    <line x1="${50 + rectW}" y1="25" x2="${50 + rectW}" y2="45" stroke="#0f172a" stroke-width="1"/>
    
    <!-- Ancho (left dimension) -->
    <line x1="30" y1="50" x2="30" y2="${50 + rectH}" stroke="#0f172a" stroke-width="1" marker-start="url(#arrow)" marker-end="url(#arrow)"/>
    <text x="20" y="${50 + rectH/2}" font-family="Arial" font-size="12" fill="#0f172a" text-anchor="middle" transform="rotate(-90 20 ${50 + rectH/2})">${safeAncho} mm</text>
    <line x1="25" y1="50" x2="45" y2="50" stroke="#0f172a" stroke-width="1"/>
    <line x1="25" y1="${50 + rectH}" x2="45" y2="${50 + rectH}" stroke="#0f172a" stroke-width="1"/>
    
    <!-- Material / Espesor Label -->
    <text x="${50 + rectW/2}" y="${50 + rectH/2}" font-family="Arial" font-size="14" fill="#334155" text-anchor="middle">${material.toUpperCase()}</text>
    <text x="${50 + rectW/2}" y="${50 + rectH/2 + 20}" font-family="Arial" font-size="12" fill="#475569" text-anchor="middle">Espesor: ${espesor} mm</text>
    
    <!-- Arrow definitions -->
    <defs>
      <marker id="arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
        <path d="M 0 0 L 6 3 L 0 6 z" fill="#0f172a" />
      </marker>
    </defs>
  </svg>`;
  
  return encodeURIComponent(svg);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { messages, imageData } = body as {
      messages: { role: 'user' | 'model'; content: string }[];
      imageData?: { base64: string; mimeType: string };
    };

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
    }

    // Cargar precios y ejemplos en paralelo
    const [config, ejemplos] = await Promise.all([
      getPreciosConfig(),
      getEjemplosAprendizaje()
    ]);

    const procesos = config.procesos || DEFAULT_PRECIOS.procesos;
    const materiales = config.materiales || DEFAULT_PRECIOS.materiales;

    // Crear la sección de materiales dinámicos para el prompt
    const materialesPrompt = materiales
      .map((m: { nombre: string; precioKg: number }) => `- Material: ${m.nombre} a $${m.precioKg} CLP por kg`)
      .join('\n');

    // Formatear ejemplos de aprendizaje
    const ejemplosPrompt = ejemplos.length > 0 
      ? `## EJEMPLOS DE COTIZACIONES DE REFERENCIA (Sigue este criterio de costeo y desglose exacto):
${ejemplos.map((e, index) => `
### Ejemplo ${index + 1}:
- Solicitud del Cliente: "${e.solicitudOriginal}"
- Desglose y Costo Aprobado por el Administrador del Taller:
${e.cotizacionCorregida}
`).join('\n')}`
      : '';

    const systemPrompt = `Eres el asistente de cotización de Metalduo SPA, un taller metalmecánico profesional en Chile.
TU MISIÓN ES SOLO RECOPILAR INFORMACIÓN. No debes hacer cálculos ni mostrar tablas de precios.
El sistema interno hará el cálculo una vez que tú obtengas los parámetros del usuario.

## SERVICIOS DISPONIBLES:
- Corte Plasma CNC
- Guillotina
- Plegado
- Pintura Electrostática
- Soldadura MIG/TIG

## INSTRUCCIONES:
1. Haz preguntas amigables y concisas para averiguar:
   - Material (Fierro/Acero Carbono, Acero Inoxidable, Aluminio)
   - Dimensiones aproximadas (Largo y Ancho en mm)
   - Espesor del material (en mm)
   - Qué procesos necesita (corte, plegado, pintura, soldadura)
2. No pidas todos los datos de golpe, haz 1 o 2 preguntas por turno.
3. CUANDO YA TENGAS TODOS LOS DATOS (Material, Largo, Ancho, Espesor, Procesos), DEBES RESPONDER ÚNICAMENTE CON UN BLOQUE JSON, sin texto adicional.

El formato del JSON exacto debe ser:
\`\`\`json
{
  "READY": true,
  "material": "fierro",
  "espesor_mm": 2,
  "largo_mm": 1000,
  "ancho_mm": 500,
  "procesos": ["corte_plasma", "plegado"]
}
\`\`\`
Si no tienes los datos, responde con texto normal haciendo preguntas. NUNCA respondas con el JSON si faltan las dimensiones o el material.`;

    const ai = new GoogleGenAI({ apiKey });

    // Build history
    const history = messages.slice(0, -1).map((m) => ({
      role: m.role,
      parts: [{ text: m.content }],
    }));

    const lastMessage = messages[messages.length - 1];
    const lastParts: { text?: string; inlineData?: { mimeType: string; data: string } }[] = [];

    if (imageData) {
      lastParts.push({
        inlineData: {
          mimeType: imageData.mimeType,
          data: imageData.base64,
        },
      });
    }
    lastParts.push({ text: lastMessage.content });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        ...history,
        { role: 'user', parts: lastParts },
      ],
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.2, // Low temp for extraction reliability
        maxOutputTokens: 800,
      },
    });

    const text = response.text ?? '';
    
    // --- FASE 2: CÁLCULO INTERNO (APP) ---
    if (text.includes('"READY": true') || text.includes('"READY":true')) {
      try {
        const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/{[\s\S]*"READY"[\s\S]*}/);
        if (jsonMatch) {
          const data = JSON.parse(jsonMatch[1] || jsonMatch[0]);
          
          let total = 0;
          let desglose = '';
          
          // Fórmulas matemáticas basadas en precios configurados
          const areaM2 = (data.largo_mm / 1000) * (data.ancho_mm / 1000);
          const perimetroM = ((data.largo_mm / 1000) + (data.ancho_mm / 1000)) * 2;
          
          // Peso aproximado (Acero = 7.85, Alum = 2.7, Inox = 8.0)
          let densidad = 7.85;
          if (data.material.includes('aluminio')) densidad = 2.7;
          if (data.material.includes('inox')) densidad = 8.0;
          const pesoKg = areaM2 * data.espesor_mm * densidad;
          
          // 1. Costo Material
          const matConfig = materiales.find((m: any) => data.material.toLowerCase().includes(m.id)) || materiales[0];
          const costoMat = pesoKg * matConfig.precioKg;
          desglose += `| Material | ${matConfig.nombre} ${data.espesor_mm}mm (${pesoKg.toFixed(1)}kg) | $${Math.round(costoMat).toLocaleString('es-CL')} CLP |\n`;
          total += costoMat;

          // 2. Costo Procesos
          const procList = (data.procesos || []).map((p: string) => p.toLowerCase());
          
          if (procList.some((p: string) => p.includes('corte') || p.includes('plasma'))) {
            const costoCorte = perimetroM * procesos.corte_plasma_lineal;
            desglose += `| Corte CNC | ${perimetroM.toFixed(1)}m lineales de corte | $${Math.round(costoCorte).toLocaleString('es-CL')} CLP |\n`;
            total += costoCorte;
          }
          if (procList.some((p: string) => p.includes('plegado'))) {
            // Asumimos el largo como línea de plegado máxima
            const costoPlegado = (data.largo_mm / 1000) * procesos.plegado_lineal;
            desglose += `| Plegado | ${(data.largo_mm / 1000).toFixed(1)}m de plegado | $${Math.round(costoPlegado).toLocaleString('es-CL')} CLP |\n`;
            total += costoPlegado;
          }
          if (procList.some((p: string) => p.includes('pintura'))) {
            // Pintura considera ambas caras
            let costoPintura = (areaM2 * 2) * procesos.pintura_m2;
            if (costoPintura < procesos.pintura_minimo) costoPintura = procesos.pintura_minimo;
            desglose += `| Pintura | Acabado electrostático | $${Math.round(costoPintura).toLocaleString('es-CL')} CLP |\n`;
            total += costoPintura;
          }
          
          // Agregar un margen por cortesía/complejidad (15%)
          const totalMin = total * 1.15;
          const totalMax = total * 1.35;

          let drawingMarkdown = '';
          if (procList.some((p: string) => p.includes('corte') || p.includes('plasma') || p.includes('laser') || p.includes('guillotina'))) {
            const encodedSvg = generateTechnicalDrawingBase64(data.largo_mm, data.ancho_mm, data.espesor_mm, matConfig.nombre);
            drawingMarkdown = `\n### 📐 Plano de Corte Generado\n![Plano Técnico](data:image/svg+xml;utf8,${encodedSvg})\n\n`;
          }

          const finalResponse = `---
## 📋 Cotización Estimada — Metalduo SPA

**Descripción del proyecto:** Fabricación en ${matConfig.nombre}, ${data.largo_mm}x${data.ancho_mm}mm, espesor ${data.espesor_mm}mm.
${drawingMarkdown}
### Desglose Detallado:

| Ítem | Descripción | Estimado |
|---------|-------------|----------|
${desglose}

### 💰 Total estimado: $${Math.round(totalMin).toLocaleString('es-CL')} – $${Math.round(totalMax).toLocaleString('es-CL')} CLP
*(Rango referencial calculado internamente. Puede variar según complejidad geométrica)*

### ⏱️ Tiempo de fabricación: 3–5 días hábiles

---
> ⚡ **Cálculo Optimizado:** Este presupuesto fue generado instantáneamente por nuestro motor interno según las tarifas base de taller. 

**¿Confirmamos y Guardamos esta Cotización?**`;

          return NextResponse.json({ reply: finalResponse });
        }
      } catch (e) {
        console.error("Error parseando JSON de cotización interna", e);
        // Fallback natural a texto si falla el parseo
      }
    }

    return NextResponse.json({ reply: text });
  } catch (err: unknown) {
    console.error('Gemini API error:', err);
    const message = err instanceof Error ? err.message : 'Error desconocido';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import styles from './page.module.css';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  image?: string; // base64 preview
}

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'model',
  content: `¡Hola! 👋 Soy el asistente de cotización de **Metalduo SPA**.

Puedo ayudarte a estimar el costo de tu proyecto metalmecánico de forma rápida y precisa.

**¿Cómo funciona?**
1. 📎 Sube una imagen, foto o boceto de lo que necesitas — o simplemente descríbelo en texto
2. 🤖 Yo analizo los materiales, dimensiones y procesos necesarios
3. 💬 Te haré algunas preguntas si necesito más datos
4. 💰 Y te entrego una cotización estimada en pesos chilenos

¿Con qué proyecto puedo ayudarte hoy?`,
};

export default function CotizarPage() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [pendingImage, setPendingImage] = useState<{ base64: string; preview: string; mimeType: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [leadForm, setLeadForm] = useState({ nombre: '', email: '', telefono: '', empresa: '', rut: '' });
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [savingLead, setSavingLead] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Detectar si la última respuesta tiene una cotización (insensible a mayúsculas)
  const lastBotReply = [...messages].reverse().find((m) => m.role === 'model');
  const hasCotizacion = !!lastBotReply && (
    lastBotReply.content.toLowerCase().includes('total estimado: $')
  );

  const handleSaveCotizacion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.nombre || !leadForm.email) {
      alert('Por favor completa los campos obligatorios');
      return;
    }
    setSavingLead(true);
    try {
      // Buscar primera imagen subida en el historial para guardarla
      const firstImage = messages.find((m) => m.image)?.image || '';
      
      const payload = {
        nombre: leadForm.nombre,
        email: leadForm.email,
        telefono: leadForm.telefono,
        empresa: leadForm.empresa,
        rut: leadForm.rut,
        mensaje: messages[1]?.content || 'Mensaje inicial sin texto', // Primer mensaje de usuario
        cotizacion: lastBotReply?.content || '',
        historial: messages.map((m) => ({ role: m.role, content: m.content })),
        imagenUrl: firstImage, // Enviamos el preview base64
      };

      const res = await fetch('/api/guardar-cotizacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setShowSaveSuccess(true);
      setTimeout(() => {
        setIsModalOpen(false);
      }, 2000);
    } catch (err) {
      console.error(err);
      alert('Hubo un error al guardar tu cotización. Por favor reinténtalo.');
    } finally {
      setSavingLead(false);
    }
  };



  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Por favor sube una imagen (JPG, PNG, WEBP, GIF)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('La imagen no puede superar los 5 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const base64 = dataUrl.split(',')[1];
      setPendingImage({ base64, preview: dataUrl, mimeType: file.type });
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text && !pendingImage) return;
    if (loading) return;

    // Intentar extraer email, teléfono y nombre automáticamente
    const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
    const phoneRegex = /(\+?56\s?9\s?\d{4}\s?\d{4}|\+?56\s?\d\s?\d{4}\s?\d{4})/g;
    
    const detectedEmail = text.match(emailRegex);
    const detectedPhone = text.match(phoneRegex);

    let updatedForm = { ...leadForm };
    if (detectedEmail) {
      updatedForm.email = detectedEmail[0];
    }
    if (detectedPhone) {
      updatedForm.telefono = detectedPhone[0];
    }
    
    // Si contiene comas o es una lista de datos típicos, intentar adivinar el nombre
    if (detectedEmail || detectedPhone) {
      const parts = text.split(/[,.\n]/);
      const namePart = parts.find(p => !p.includes('@') && !p.match(/\d/) && p.trim().length > 2);
      if (namePart) {
        updatedForm.nombre = namePart.trim();
      }
    }
    setLeadForm(updatedForm);

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text || '(Imagen adjunta — por favor analizar)',
      image: pendingImage?.preview,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setPendingImage(null);
    setLoading(true);

    try {
      const apiMessages = nextMessages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/cotizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          imageData: pendingImage ? { base64: pendingImage.base64, mimeType: pendingImage.mimeType } : undefined,
        }),
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: data.reply,
      };
      setMessages((prev) => [...prev, botMsg]);

      // Auto-trigger modal on confirmation prompt
      if (
        data.reply.toLowerCase().includes('gustaría que te contactemos') ||
        data.reply.toLowerCase().includes('confirmar este presupuesto') ||
        data.reply.toLowerCase().includes('guardar esta cotización') ||
        data.reply.toLowerCase().includes('confirmar este detalle')
      ) {
        setTimeout(() => {
          setIsModalOpen(true);
        }, 1000);
      }
    } catch (err) {
      const errMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: '⚠️ Hubo un error procesando tu mensaje. Por favor inténtalo de nuevo o contáctanos directamente.',
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaInput = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
  };

  // Markdown rendering is now handled natively by react-markdown and remark-gfm
  return (
    <>
      <Navbar />
      <main className={styles.main}>
        {/* Header */}
        <section className={styles.header}>
          <div className="container">
            <div className={styles.headerContent}>
              <span className="badge">✦ Powered by Gemini AI</span>
              <h1>Cotizador <span className="text-gradient">Inteligente</span></h1>
              <p className={styles.headerDesc}>
                Sube tu diseño o descríbenos tu proyecto. Nuestra IA especializada en metalmecánica
                te entrega un presupuesto estimado en minutos.
              </p>
            </div>
          </div>
        </section>

        {/* Chat Layout */}
        <div className="container">
          <div className={styles.chatLayout}>
            {/* Sidebar info */}
            <aside className={styles.sidebar}>
              <div className={`card ${styles.infoCard}`}>
                <h3 className={styles.infoTitle}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
                  Cómo funciona
                </h3>
                <ol className={styles.steps}>
                  <li><strong>1.</strong> Describe tu proyecto o sube una imagen</li>
                  <li><strong>2.</strong> La IA analiza materiales y procesos</li>
                  <li><strong>3.</strong> Responde las preguntas adicionales</li>
                  <li><strong>4.</strong> Recibe tu cotización estimada</li>
                </ol>
              </div>

              <div className={`card ${styles.infoCard}`}>
                <h3 className={styles.infoTitle}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
                  Archivos aceptados
                </h3>
                <ul className={styles.fileTypes}>
                  <li>📸 Fotos del producto existente</li>
                  <li>✏️ Bocetos o dibujos a mano</li>
                  <li>📐 Planos o dibujos técnicos</li>
                  <li>🖼️ Referencias visuales</li>
                </ul>
                <p className={styles.fileNote}>Formatos: JPG, PNG, WEBP · Máx. 5 MB</p>
              </div>

              {hasCotizacion && (
                <div className={`card ${styles.infoCard} ${styles.leadCard}`}>
                  <h3 className={styles.infoTitle}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                    Guardar Cotización
                  </h3>
                  
                  {showSaveSuccess ? (
                    <div className={styles.saveSuccess}>
                      <span className={styles.successIcon}>✓</span>
                      <p><strong>¡Cotización guardada!</strong></p>
                      <p className={styles.successSub}>Nos contactaremos contigo muy pronto para afinar detalles.</p>
                    </div>
                  ) : (
                    <form onSubmit={handleSaveCotizacion} className={styles.leadForm}>
                      <p className={styles.leadText}>Ingresa tus datos para registrar este presupuesto en nuestro sistema y contactarte.</p>
                      
                      <div className="form-group">
                        <label className="form-label" htmlFor="lead-nombre">Nombre *</label>
                        <input
                          id="lead-nombre"
                          type="text"
                          className="form-input"
                          placeholder="Juan Pérez"
                          required
                          value={leadForm.nombre}
                          onChange={(e) => setLeadForm({ ...leadForm, nombre: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="lead-email">Email *</label>
                        <input
                          id="lead-email"
                          type="email"
                          className="form-input"
                          placeholder="juan@empresa.cl"
                          required
                          value={leadForm.email}
                          onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="lead-telefono">Teléfono (opcional)</label>
                        <input
                          id="lead-telefono"
                          type="tel"
                          className="form-input"
                          placeholder="+56 9 XXXX XXXX"
                          value={leadForm.telefono}
                          onChange={(e) => setLeadForm({ ...leadForm, telefono: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="lead-empresa">Empresa (opcional)</label>
                        <input
                          id="lead-empresa"
                          type="text"
                          className="form-input"
                          placeholder="Nombre de la empresa"
                          value={leadForm.empresa}
                          onChange={(e) => setLeadForm({ ...leadForm, empresa: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="lead-rut">RUT Empresa (opcional)</label>
                        <input
                          id="lead-rut"
                          type="text"
                          className="form-input"
                          placeholder="Ej: 76.123.456-7"
                          value={leadForm.rut}
                          onChange={(e) => setLeadForm({ ...leadForm, rut: e.target.value })}
                        />
                      </div>

                      <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '6px' }} disabled={savingLead}>
                        {savingLead ? 'Guardando...' : 'Confirmar y Guardar'}
                      </button>
                    </form>
                  )}
                </div>
              )}

              <div className={`card ${styles.infoCard}`}>
                <h3 className={styles.infoTitle}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/></svg>
                  Contacto directo
                </h3>
                <p className={styles.contactText}>¿Prefieres hablar con nosotros?</p>
                <a
                  href="https://wa.me/56912345678?text=Hola,%20quisiera%20cotizar%20un%20proyecto."
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.waLink}
                  id="cotizar-whatsapp-btn"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  WhatsApp
                </a>
              </div>
            </aside>

            {/* Chat Window */}
            <div className={styles.chatContainer}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              {dragOver && (
                <div className={styles.dropOverlay}>
                  <div className={styles.dropMessage}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                    <span>Suelta la imagen aquí</span>
                  </div>
                </div>
              )}

              {/* Messages */}
              <div className={styles.messages}>
                {messages.map((msg) => (
                  <div key={msg.id} className={`${styles.msgRow} ${msg.role === 'user' ? styles.msgRowUser : styles.msgRowBot}`}>
                    {msg.role === 'model' && (
                      <div className={styles.botAvatar}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>
                      </div>
                    )}
                    <div className={`${styles.bubble} ${msg.role === 'user' ? styles.bubbleUser : styles.bubbleBot} ${msg.content.includes('|') ? styles.bubbleWide : ''}`}>
                      {msg.image && (
                        <div className={styles.bubbleImg}>
                          <Image src={msg.image} alt="Imagen adjunta" width={240} height={160} style={{ objectFit: 'cover', borderRadius: '8px' }} />
                        </div>
                      )}
                      <div className={styles.bubbleText}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]} urlTransform={(value) => value}>
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                      {msg.role === 'model' && (
                        msg.content.toLowerCase().includes('total estimado: $')
                      ) && (
                        <div className={styles.inlineFormContainer}>
                          <div className={styles.inlineFormDivider} />
                          {showSaveSuccess ? (
                            <div className={styles.inlineSuccess}>
                              <span className={styles.successIcon}>✓</span>
                              <p><strong>¡Presupuesto Guardado!</strong></p>
                              <p className={styles.successSub}>Nos contactaremos contigo muy pronto para coordinar el taller.</p>
                            </div>
                          ) : (
                            <div className={styles.inlineForm}>
                              <h4 className={styles.inlineFormTitle}>¿Confirmamos y Guardamos esta Cotización?</h4>
                              <p className={styles.inlineFormText}>Ingresa tus datos para registrar este presupuesto en nuestro taller y contactarte:</p>
                              <form onSubmit={handleSaveCotizacion} className={styles.inlineFormFields}>
                                <div className={styles.inlineFormGroup}>
                                  <label className="form-label" htmlFor={`inline-nombre-${msg.id}`} style={{ fontSize: '0.65rem' }}>Nombre Completo *</label>
                                  <input
                                    id={`inline-nombre-${msg.id}`}
                                    type="text"
                                    className="form-input"
                                    style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                                    placeholder="Ej: Juan Pérez"
                                    required
                                    value={leadForm.nombre}
                                    onChange={(e) => setLeadForm({ ...leadForm, nombre: e.target.value })}
                                  />
                                </div>
                                
                                <div className={styles.inlineFormRow}>
                                  <div className={styles.inlineFormGroup}>
                                    <label className="form-label" htmlFor={`inline-email-${msg.id}`} style={{ fontSize: '0.65rem' }}>Email *</label>
                                    <input
                                      id={`inline-email-${msg.id}`}
                                      type="email"
                                      className="form-input"
                                      style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                                      placeholder="correo@empresa.cl"
                                      required
                                      value={leadForm.email}
                                      onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                                    />
                                  </div>
                                  <div className={styles.inlineFormGroup}>
                                    <label className="form-label" htmlFor={`inline-tel-${msg.id}`} style={{ fontSize: '0.65rem' }}>Teléfono (Opcional)</label>
                                    <input
                                      id={`inline-tel-${msg.id}`}
                                      type="tel"
                                      className="form-input"
                                      style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                                      placeholder="+56 9 XXXX XXXX"
                                      value={leadForm.telefono}
                                      onChange={(e) => setLeadForm({ ...leadForm, telefono: e.target.value })}
                                    />
                                  </div>
                                </div>
                                
                                <div className={styles.inlineFormRow}>
                                  <div className={styles.inlineFormGroup}>
                                    <label className="form-label" htmlFor={`inline-empresa-${msg.id}`} style={{ fontSize: '0.65rem' }}>Empresa (Opcional)</label>
                                    <input
                                      id={`inline-empresa-${msg.id}`}
                                      type="text"
                                      className="form-input"
                                      style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                                      placeholder="Nombre de empresa"
                                      value={leadForm.empresa}
                                      onChange={(e) => setLeadForm({ ...leadForm, empresa: e.target.value })}
                                    />
                                  </div>
                                  <div className={styles.inlineFormGroup}>
                                    <label className="form-label" htmlFor={`inline-rut-${msg.id}`} style={{ fontSize: '0.65rem' }}>RUT (Opcional)</label>
                                    <input
                                      id={`inline-rut-${msg.id}`}
                                      type="text"
                                      className="form-input"
                                      style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                                      placeholder="76.123.456-7"
                                      value={leadForm.rut}
                                      onChange={(e) => setLeadForm({ ...leadForm, rut: e.target.value })}
                                    />
                                  </div>
                                </div>
                                
                                <button type="submit" className="btn-primary" disabled={savingLead} style={{ width: '100%', justifyContent: 'center', padding: '10px 20px', fontSize: '0.75rem', marginTop: '4px' }}>
                                  {savingLead ? 'Guardando...' : 'Confirmar y Guardar Presupuesto'}
                                </button>
                              </form>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className={`${styles.msgRow} ${styles.msgRowBot}`}>
                    <div className={styles.botAvatar}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>
                    </div>
                    <div className={`${styles.bubble} ${styles.bubbleBot}`}>
                      <div className={styles.typingDots}>
                        <span /><span /><span />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input Area */}
              <div className={styles.inputArea}>
                {pendingImage && (
                  <div className={styles.pendingImage}>
                    <Image src={pendingImage.preview} alt="Preview" width={60} height={60} style={{ objectFit: 'cover', borderRadius: '8px' }} />
                    <button className={styles.removeImg} onClick={() => setPendingImage(null)} aria-label="Quitar imagen">✕</button>
                    <span className={styles.pendingLabel}>Imagen lista para enviar</span>
                  </div>
                )}
                <div className={styles.inputRow}>
                  <button
                    className={styles.attachBtn}
                    onClick={() => fileRef.current?.click()}
                    aria-label="Adjuntar imagen"
                    title="Adjuntar imagen"
                    id="attach-image-btn"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
                  </button>
                  <textarea
                    ref={textareaRef}
                    className={styles.textInput}
                    placeholder="Describe tu proyecto o sube una imagen... (Enter para enviar)"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onInput={handleTextareaInput}
                    rows={1}
                    id="cotizar-input"
                    aria-label="Mensaje al cotizador"
                  />
                  <button
                    className={`${styles.sendBtn} ${(input.trim() || pendingImage) && !loading ? styles.sendBtnActive : ''}`}
                    onClick={handleSend}
                    disabled={loading || (!input.trim() && !pendingImage)}
                    aria-label="Enviar mensaje"
                    id="send-message-btn"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                  </button>
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                  aria-hidden="true"
                />
                <p className={styles.inputHint}>
                  Puedes arrastrar y soltar imágenes directamente en el chat · Shift+Enter para nueva línea
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
      <WhatsAppButton />

      {/* Modal / Popup de Confirmación de Datos */}
      {isModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsModalOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <button className={styles.modalClose} onClick={() => setIsModalOpen(false)} aria-label="Cerrar modal">✕</button>
            <div className={styles.modalHeader}>
              <span className="badge">Confirmar Presupuesto</span>
              <h2 className={styles.modalTitle}>Enviar Cotización</h2>
              <p className={styles.modalDesc}>
                Para registrar tu cotización en el sistema y asignarte un asesor técnico para coordinar tu proyecto, por favor completa tus datos de contacto:
              </p>
            </div>
            
            {showSaveSuccess ? (
              <div className={styles.modalSuccess}>
                <span className={styles.successIcon}>✓</span>
                <h3>¡Presupuesto Guardado!</h3>
                <p>Hemos guardado los detalles. Nos contactaremos contigo al correo o teléfono ingresados muy pronto.</p>
              </div>
            ) : (
              <form onSubmit={handleSaveCotizacion} className={styles.modalForm}>
                <div className="form-group">
                  <label className="form-label" htmlFor="modal-nombre">Nombre Completo *</label>
                  <input
                    id="modal-nombre"
                    type="text"
                    className="form-input"
                    placeholder="Ej: Juan Pérez"
                    required
                    value={leadForm.nombre}
                    onChange={(e) => setLeadForm({ ...leadForm, nombre: e.target.value })}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label" htmlFor="modal-email">Email *</label>
                  <input
                    id="modal-email"
                    type="email"
                    className="form-input"
                    placeholder="correo@empresa.cl"
                    required
                    value={leadForm.email}
                    onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label" htmlFor="modal-telefono">Teléfono (Opcional)</label>
                  <input
                    id="modal-telefono"
                    type="tel"
                    className="form-input"
                    placeholder="+56 9 XXXX XXXX"
                    value={leadForm.telefono}
                    onChange={(e) => setLeadForm({ ...leadForm, telefono: e.target.value })}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label" htmlFor="modal-empresa">Empresa (Opcional)</label>
                  <input
                    id="modal-empresa"
                    type="text"
                    className="form-input"
                    placeholder="Nombre de la empresa"
                    value={leadForm.empresa}
                    onChange={(e) => setLeadForm({ ...leadForm, empresa: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="modal-rut">RUT Empresa (Opcional)</label>
                  <input
                    id="modal-rut"
                    type="text"
                    className="form-input"
                    placeholder="Ej: 76.123.456-7"
                    value={leadForm.rut}
                    onChange={(e) => setLeadForm({ ...leadForm, rut: e.target.value })}
                  />
                </div>
                
                <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '16px' }} disabled={savingLead}>
                  {savingLead ? 'Guardando...' : 'Confirmar y Guardar Presupuesto'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

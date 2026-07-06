'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut, 
  User 
} from 'firebase/auth';
import { 
  collection, 
  getDocs, 
  doc, 
  updateDoc, 
  orderBy, 
  query, 
  getDoc,
  setDoc 
} from 'firebase/firestore';
import { auth, db, googleProvider } from '@/lib/firebase';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import styles from './page.module.css';

interface CotizacionDoc {
  id: string;
  cliente: {
    nombre: string;
    email: string;
    telefono: string;
  };
  proyecto: {
    descripcion: string;
    imagenUrl: string;
  };
  cotizacionEstimada: string;
  historialConversacion: { role: string; content: string }[];
  estado: string;
  fechaCreacion: any;
}

interface PreciosConfig {
  procesos: {
    corte_plasma_lineal: number;
    guillotina_lineal: number;
    plegado_lineal: number;
    pintura_m2: number;
    pintura_minimo: number;
    soldadura_mig_hora: number;
    soldadura_tig_hora: number;
  };
  materiales: { id: string; nombre: string; precioKg: number }[];
}

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  
  // Login Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // App Tabs
  const [activeTab, setActiveTab] = useState<'leads' | 'precios'>('leads');

  // Leads State
  const [cotizaciones, setCotizaciones] = useState<CotizacionDoc[]>([]);
  const [selectedCot, setSelectedCot] = useState<CotizacionDoc | null>(null);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadsFilter, setLeadsFilter] = useState('todos');

  // Precios State
  const [precios, setPrecios] = useState<PreciosConfig | null>(null);
  const [newMaterial, setNewMaterial] = useState({ nombre: '', precioKg: '' });
  const [savingPrecios, setSavingPrecios] = useState(false);

  // Aprendizaje / Training State
  const [editedCotizacionText, setEditedCotizacionText] = useState('');
  const [trainingStatus, setTrainingStatus] = useState<'idle' | 'saving' | 'success'>('idle');

  // We check if the logged in user is the admin.
  // Using an environment variable or falling back to a default if not set.
  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'santisoftai@gmail.com';
  const isAdmin = user?.email?.toLowerCase() === adminEmail.toLowerCase();

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Fetch Leads from Firestore
  const fetchLeads = async () => {
    if (!user) return;
    setLeadsLoading(true);
    try {
      const q = query(collection(db, 'cotizaciones'), orderBy('fechaCreacion', 'desc'));
      const querySnapshot = await getDocs(q);
      const list: CotizacionDoc[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data() as Omit<CotizacionDoc, 'id'>;
        // Si es el superadministrador, ve todo. Si no, solo ve las asociadas a su email.
        if (isAdmin || data.cliente?.email?.toLowerCase() === user.email?.toLowerCase()) {
          list.push({ id: doc.id, ...data } as CotizacionDoc);
        }
      });
      setCotizaciones(list);
    } catch (err) {
      console.error('Error fetching leads:', err);
    } finally {
      setLeadsLoading(false);
    }
  };

  // Fetch Precios Config
  const fetchPrecios = async () => {
    if (!isAdmin) return; // Solo el admin puede cargar/ver la configuración de precios base
    try {
      const docSnap = await getDoc(doc(db, 'configuracion', 'precios'));
      if (docSnap.exists()) {
        setPrecios(docSnap.data() as PreciosConfig);
      } else {
        // Si no existe el documento en Firestore, cargamos los valores por defecto en el estado
        // para que el administrador pueda ver los campos y presionar "Guardar" para crearlo.
        const defaultPrecios: PreciosConfig = {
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
        setPrecios(defaultPrecios);
      }
    } catch (err) {
      console.error('Error fetching precios:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchLeads();
      fetchPrecios();
    }
  }, [user, user?.email]);

  // Logins
  const handleGoogleLogin = async () => {
    setLoginError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      setLoginError('Error al iniciar sesión con Google: ' + err.message);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      setLoginError('Email o contraseña incorrectos.');
    }
  };

  const handleLogout = () => {
    signOut(auth);
    setSelectedCot(null);
  };

  // Sincronizar cotización para edición cuando se selecciona un lead
  useEffect(() => {
    if (selectedCot) {
      setEditedCotizacionText(selectedCot.cotizacionEstimada);
      setTrainingStatus('idle');
    }
  }, [selectedCot]);

  // Enviar ejemplo para entrenamiento de la IA
  const handleTrainIA = async () => {
    if (!selectedCot) return;
    setTrainingStatus('saving');
    try {
      const res = await fetch('/api/guardar-ejemplo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          solicitudOriginal: selectedCot.proyecto.descripcion,
          cotizacionCorregida: editedCotizacionText,
          categoria: selectedCot.proyecto.descripcion.toLowerCase().includes('bandeja') ? 'bandeja' : 'general',
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setTrainingStatus('success');
      alert('¡Excelente! El ejemplo se guardó y la IA aprenderá de este caso en futuras cotizaciones.');
    } catch (err) {
      console.error(err);
      alert('Error al guardar el ejemplo de entrenamiento.');
      setTrainingStatus('idle');
    }
  };

  // Cambiar estado del lead
  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const docRef = doc(db, 'cotizaciones', id);
      await updateDoc(docRef, { estado: newStatus });
      
      // Update local state
      setCotizaciones((prev) => 
        prev.map((c) => c.id === id ? { ...c, estado: newStatus } : c)
      );
      if (selectedCot?.id === id) {
        setSelectedCot((prev) => prev ? { ...prev, estado: newStatus } : null);
      }
    } catch (err) {
      console.error('Error updating status:', err);
      alert('No se pudo actualizar el estado');
    }
  };

  // Guardar tabla de precios y materiales en Firestore
  const handleSavePrecios = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!precios) return;
    setSavingPrecios(true);
    try {
      await setDoc(doc(db, 'configuracion', 'precios'), precios);
      alert('Configuración de precios y materiales guardada con éxito.');
    } catch (err) {
      console.error(err);
      alert('Error al guardar la configuración.');
    } finally {
      setSavingPrecios(false);
    }
  };

  // Modificar inputs de procesos
  const handleProcesoChange = (key: keyof PreciosConfig['procesos'], val: number) => {
    if (!precios) return;
    setPrecios({
      ...precios,
      procesos: {
        ...precios.procesos,
        [key]: val
      }
    });
  };

  // Modificar precio de material existente
  const handleMaterialChange = (index: number, val: number) => {
    if (!precios) return;
    const newMateriales = [...precios.materiales];
    newMateriales[index].precioKg = val;
    setPrecios({ ...precios, materiales: newMateriales });
  };

  // Agregar nuevo material
  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!precios || !newMaterial.nombre || !newMaterial.precioKg) return;
    
    const materialId = newMaterial.nombre.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const newMat = {
      id: materialId,
      nombre: newMaterial.nombre,
      precioKg: parseFloat(newMaterial.precioKg)
    };

    setPrecios({
      ...precios,
      materiales: [...precios.materiales, newMat]
    });
    setNewMaterial({ nombre: '', precioKg: '' });
  };

  // Eliminar material
  const handleDeleteMaterial = (index: number) => {
    if (!precios) return;
    const newMateriales = precios.materiales.filter((_, i) => i !== index);
    setPrecios({ ...precios, materiales: newMateriales });
  };

  // Filtered Leads
  const filteredCotizaciones = cotizaciones.filter((c) => {
    if (leadsFilter === 'todos') return true;
    return c.estado === leadsFilter;
  });

  if (authLoading) {
    return (
      <div className={styles.loadingScreen}>
        <div className="typingDots">
          <span /><span /><span />
        </div>
        <p>Verificando credenciales administrativas...</p>
      </div>
    );
  }

  // ──────── PANTALLA LOGIN ────────
  if (!user) {
    return (
      <>
        <Navbar />
        <main className={styles.loginMain}>
          <div className="grid-bg" aria-hidden="true" />
          <div className={`card ${styles.loginCard}`}>
            <h2>Acceso Administrativo</h2>
            <p className={styles.loginSubtitle}>Panel de Control Metalduo SPA</p>

            {loginError && <div className={styles.loginError}>{loginError}</div>}

            <form onSubmit={handleEmailLogin} className={styles.loginForm}>
              <div className="form-group">
                <label className="form-label" htmlFor="admin-email">Correo Electrónico</label>
                <input
                  id="admin-email"
                  type="email"
                  className="form-input"
                  placeholder="admin@metalduo.cl"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="admin-password">Contraseña</label>
                <input
                  id="admin-password"
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                Entrar con Correo
              </button>
            </form>

            <div className={styles.divider}>
              <span>o</span>
            </div>

            <button onClick={handleGoogleLogin} className={styles.googleBtn}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Entrar con Google
            </button>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // ──────── PANEL ADMINISTRATIVO PRINCIPAL ────────
  return (
    <>
      <Navbar />
      <main className={styles.adminMain}>
        <section className={styles.adminHeader}>
          <div className="container">
            <div className={styles.headerRow}>
              <div>
                <span className={`badge ${isAdmin ? 'badge-blue' : ''}`}>{isAdmin ? 'Administrador' : 'Cliente'}</span>
                <h1>{isAdmin ? 'Panel de ' : 'Mis '}<span className="text-gradient">{isAdmin ? 'Control' : 'Cotizaciones'}</span></h1>
              </div>
              <div className={styles.userControls}>
                <span className={styles.userInfo}>{user.email}</span>
                <button onClick={handleLogout} className="btn-secondary">Cerrar Sesión</button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className={styles.tabsRow}>
              <button 
                className={`${styles.tabBtn} ${activeTab === 'leads' ? styles.tabBtnActive : ''}`}
                onClick={() => setActiveTab('leads')}
              >
                {isAdmin ? '📥 Cotizaciones y Leads' : '📋 Historial de Mis Cotizaciones'}
              </button>
              {isAdmin && (
                <button 
                  className={`${styles.tabBtn} ${activeTab === 'precios' ? styles.tabBtnActive : ''}`}
                  onClick={() => setActiveTab('precios')}
                >
                  ⚙️ Precios Base y Materiales
                </button>
              )}
            </div>
          </div>
        </section>

        <div className="container" style={{ paddingBottom: '60px' }}>
          {/* TAB 1: LISTADO DE LEADS */}
          {activeTab === 'leads' && (
            <div className={styles.leadsLayout}>
              {/* Sidebar de filtros */}
              <aside className={styles.leadsSidebar}>
                <div className={`card ${styles.filterCard}`}>
                  <h3>Filtrar por estado</h3>
                  <div className={styles.filterBtns}>
                    {[
                      { id: 'todos', label: 'Todos' },
                      { id: 'nuevo', label: 'Nuevo 🆕' },
                      { id: 'en_revision', label: 'En Revisión 🛠️' },
                      { id: 'contactado', label: 'Contactado 📞' },
                      { id: 'aceptado', label: 'Aceptado ✅' },
                      { id: 'rechazado', label: 'Rechazado ✕' },
                    ].map((btn) => (
                      <button
                        key={btn.id}
                        className={`${styles.filterBtn} ${leadsFilter === btn.id ? styles.filterBtnActive : ''}`}
                        onClick={() => setLeadsFilter(btn.id)}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              </aside>

              {/* Contenido / Listado */}
              <div className={styles.leadsListWrap}>
                {leadsLoading ? (
                  <p>Cargando leads de Firestore...</p>
                ) : filteredCotizaciones.length === 0 ? (
                  <div className={`card ${styles.emptyState}`}>
                    <p>No hay cotizaciones registradas en este estado.</p>
                  </div>
                ) : (
                  <div className={styles.leadsGrid}>
                    <div className={styles.listCol}>
                      {filteredCotizaciones.map((cot) => (
                        <div 
                          key={cot.id} 
                          className={`card ${styles.leadItem} ${selectedCot?.id === cot.id ? styles.leadItemActive : ''}`}
                          onClick={() => setSelectedCot(cot)}
                        >
                          <div className={styles.leadHeader}>
                            <strong>{cot.cliente.nombre}</strong>
                            <span className={`${styles.statusBadge} ${styles['status_' + cot.estado]}`}>
                              {cot.estado}
                            </span>
                          </div>
                          <p className={styles.leadEmail}>{cot.cliente.email}</p>
                          <p className={styles.leadDesc} style={{ fontSize: '0.82rem' }}>
                            {cot.proyecto.descripcion.slice(0, 90)}...
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Detalle del Lead Seleccionado */}
                    <div className={styles.detailCol}>
                      {selectedCot ? (
                        <div className={`card ${styles.detailCard}`}>
                          <h2>Detalle del Lead</h2>
                          
                          {/* Info Cliente */}
                          <div className={styles.detailSection}>
                            <h3>Datos del Cliente</h3>
                            <p><strong>Nombre:</strong> {selectedCot.cliente.nombre}</p>
                            <p><strong>Email:</strong> {selectedCot.cliente.email}</p>
                            <p><strong>Teléfono:</strong> {selectedCot.cliente.telefono || 'No provisto'}</p>
                          </div>

                          {/* Cambiar Estado */}
                          <div className={styles.detailSection}>
                            <h3>Estado Interno</h3>
                            <div className={styles.statusControls}>
                              {['nuevo', 'en_revision', 'contactado', 'aceptado', 'rechazado'].map((status) => (
                                <button
                                  key={status}
                                  className={`${styles.statusBtn} ${selectedCot.estado === status ? styles['statusBtn_' + status] : ''}`}
                                  onClick={() => handleStatusChange(selectedCot.id, status)}
                                >
                                  {status}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Imagen adjunta */}
                          {selectedCot.proyecto.imagenUrl && (
                            <div className={styles.detailSection}>
                              <h3>Imagen / Diseño Adjunto</h3>
                              <div className={styles.detailImg}>
                                <Image 
                                  src={selectedCot.proyecto.imagenUrl} 
                                  alt="Diseño cliente" 
                                  width={400} 
                                  height={260} 
                                  style={{ objectFit: 'contain', borderRadius: '8px' }} 
                                />
                              </div>
                            </div>
                          )}

                          {/* Cotización Estimada */}
                          <div className={styles.detailSection}>
                            <h3>Cotización de la IA {isAdmin && '(Editable)'}</h3>
                            {isAdmin ? (
                              <textarea
                                className="form-textarea"
                                style={{ minHeight: '240px', fontFamily: 'monospace', fontSize: '0.85rem' }}
                                value={editedCotizacionText}
                                onChange={(e) => setEditedCotizacionText(e.target.value)}
                              />
                            ) : (
                              <pre className={styles.cotizacionPre}>
                                {selectedCot.cotizacionEstimada}
                              </pre>
                            )}
                          </div>

                          {/* Acciones */}
                          <div className={styles.actionRow} style={{ flexWrap: 'wrap' }}>
                            <a
                              href={`https://wa.me/${selectedCot.cliente.telefono.replace(/[^0-9]/g, '')}?text=Hola%20${selectedCot.cliente.nombre},%20te%20escribimos%20de%20Metalduo%20con%20respecto%20a%20tu%20cotizaci%C3%B3n.`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-primary"
                            >
                              📞 WhatsApp Cliente
                            </a>
                            <a href={`mailto:${selectedCot.cliente.email}`} className="btn-secondary">
                              ✉️ Enviar Correo
                            </a>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={handleTrainIA}
                                className="btn-secondary"
                                style={{ borderColor: 'var(--orange)', color: 'var(--orange-light)' }}
                                disabled={trainingStatus === 'saving'}
                              >
                                {trainingStatus === 'saving' ? 'Enseñando...' : '🧠 Aprobar y Enseñar a la IA'}
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className={`card ${styles.emptyState}`} style={{ height: '100%' }}>
                          <p>Selecciona una cotización de la lista para ver su detalle.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: EDICIÓN DE PRECIOS Y MATERIALES */}
          {activeTab === 'precios' && (
            <div className={styles.preciosLayout}>
              {precios ? (
                <form onSubmit={handleSavePrecios} className={styles.preciosForm}>
                  {/* Procesos */}
                  <div className={`card ${styles.preciosCard}`}>
                    <h2>Precios Base de Procesos (CLP)</h2>
                    <p className={styles.cardDesc}>Gemini utilizará estos precios para estimar la mano de obra y el corte.</p>
                    
                    <div className={styles.formGrid}>
                      <div className="form-group">
                        <label className="form-label">Corte Plasma CNC (por metro lineal)</label>
                        <input
                          type="number"
                          className="form-input"
                          value={precios.procesos.corte_plasma_lineal}
                          onChange={(e) => handleProcesoChange('corte_plasma_lineal', parseInt(e.target.value))}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Guillotina (por metro lineal)</label>
                        <input
                          type="number"
                          className="form-input"
                          value={precios.procesos.guillotina_lineal}
                          onChange={(e) => handleProcesoChange('guillotina_lineal', parseInt(e.target.value))}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Plegadora (por metro doblado)</label>
                        <input
                          type="number"
                          className="form-input"
                          value={precios.procesos.plegado_lineal}
                          onChange={(e) => handleProcesoChange('plegado_lineal', parseInt(e.target.value))}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Pintura Electrostática (por m²)</label>
                        <input
                          type="number"
                          className="form-input"
                          value={precios.procesos.pintura_m2}
                          onChange={(e) => handleProcesoChange('pintura_m2', parseInt(e.target.value))}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Cobro Mínimo Pintura Electrostática</label>
                        <input
                          type="number"
                          className="form-input"
                          value={precios.procesos.pintura_minimo}
                          onChange={(e) => handleProcesoChange('pintura_minimo', parseInt(e.target.value))}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Soldadura MIG (por hora)</label>
                        <input
                          type="number"
                          className="form-input"
                          value={precios.procesos.soldadura_mig_hora}
                          onChange={(e) => handleProcesoChange('soldadura_mig_hora', parseInt(e.target.value))}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Soldadura TIG (por hora)</label>
                        <input
                          type="number"
                          className="form-input"
                          value={precios.procesos.soldadura_tig_hora}
                          onChange={(e) => handleProcesoChange('soldadura_tig_hora', parseInt(e.target.value))}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Materiales */}
                  <div className={`card ${styles.preciosCard}`}>
                    <h2>Costos de Materiales (por Kg)</h2>
                    <p className={styles.cardDesc}>Añade, edita o elimina materiales. Gemini se adaptará inmediatamente.</p>

                    <div className={styles.materialesList}>
                      {precios.materiales.map((mat, i) => (
                        <div key={mat.id} className={styles.materialRow}>
                          <span className={styles.materialName}>{mat.nombre}</span>
                          <div className={styles.materialValGroup}>
                            <input
                              type="number"
                              className="form-input"
                              value={mat.precioKg}
                              onChange={(e) => handleMaterialChange(i, parseFloat(e.target.value))}
                              style={{ width: '120px' }}
                            />
                            <span className={styles.inputUnit}>CLP/Kg</span>
                            <button
                              type="button"
                              className={styles.deleteMatBtn}
                              onClick={() => handleDeleteMaterial(i)}
                              title="Eliminar Material"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Agregar nuevo material */}
                    <div className={styles.addMaterialBox}>
                      <h3>Agregar Nuevo Material</h3>
                      <div className={styles.addMaterialInputs}>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="Ej: Acero Inoxidable 316"
                          value={newMaterial.nombre}
                          onChange={(e) => setNewMaterial({ ...newMaterial, nombre: e.target.value })}
                        />
                        <input
                          type="number"
                          className="form-input"
                          placeholder="Precio por Kg"
                          value={newMaterial.precioKg}
                          onChange={(e) => setNewMaterial({ ...newMaterial, precioKg: e.target.value })}
                          style={{ width: '150px' }}
                        />
                        <button type="button" onClick={handleAddMaterial} className="btn-secondary">
                          ＋ Agregar
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Guardar cambios */}
                  <div className={styles.submitRow}>
                    <button type="submit" className="btn-primary" style={{ padding: '16px 32px' }} disabled={savingPrecios}>
                      {savingPrecios ? 'Guardando en la Nube...' : 'Guardar y Publicar Tarifas'}
                    </button>
                  </div>
                </form>
              ) : (
                <p>Cargando lista de tarifas...</p>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

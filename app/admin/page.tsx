'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { initializeApp, getApps, getApp, deleteApp } from 'firebase/app';
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut, 
  User,
  updatePassword,
  getAuth,
  createUserWithEmailAndPassword
} from 'firebase/auth';
import { 
  collection, 
  getDocs, 
  doc, 
  updateDoc, 
  orderBy, 
  query, 
  getDoc,
  setDoc,
  deleteDoc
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

interface UsuarioDoc {
  id: string;
  nombre: string;
  email: string;
  rol: 'admin' | 'vendedor' | 'cliente';
  estado: 'pendiente' | 'activo';
}

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  
  // Login Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // App Tabs
  const [activeTab, setActiveTab] = useState<'leads' | 'precios' | 'usuarios'>('leads');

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

  // Usuarios State
  const [role, setRole] = useState<'admin' | 'vendedor' | 'cliente' | null>(null);
  const [usuarios, setUsuarios] = useState<UsuarioDoc[]>([]);
  const [usuariosLoading, setUsuariosLoading] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('metalduo');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'vendedor' | 'cliente'>('vendedor');
  const [creatingUser, setCreatingUser] = useState(false);

  // Editing User State
  const [editingUser, setEditingUser] = useState<UsuarioDoc | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserRole, setEditUserRole] = useState<'admin' | 'vendedor' | 'cliente'>('vendedor');
  const [editUserEstado, setEditUserEstado] = useState<'pendiente' | 'activo'>('pendiente');
  const [editUserCambiarPassword, setEditUserCambiarPassword] = useState(false);

  // Forced Password Change State
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [newPasswordVal, setNewPasswordVal] = useState('');
  const [confirmPasswordVal, setConfirmPasswordVal] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState('');

  // Custom Modal/Toast State
  const [modalMessage, setModalMessage] = useState<{ 
    title: string; 
    text: string; 
    type: 'success' | 'error' | 'confirm' | 'info'; 
    onConfirm?: () => void;
  } | null>(null);

  // We check if the logged in user is the admin.
  // Using an environment variable or falling back to a default if not set.
  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'santisoftai@gmail.com';
  const isSuperAdmin = user?.email?.toLowerCase() === adminEmail.toLowerCase();
  const isAdmin = isSuperAdmin || role === 'admin';
  const isVendedor = role === 'vendedor';

  // Load user role and status from Firestore
  useEffect(() => {
    const loadUserRoleAndStatus = async () => {
      if (!user) {
        setRole(null);
        setMustChangePassword(false);
        return;
      }
      try {
        const docRef = doc(db, 'usuarios', user.email?.toLowerCase() || '');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setRole(data.rol || 'cliente');
          if (data.cambiarPassword === true) {
            setMustChangePassword(true);
          }
        } else {
          setRole('cliente');
          setMustChangePassword(false);
        }
      } catch (err) {
        console.error('Error fetching user role/status:', err);
        setRole('cliente');
        setMustChangePassword(false);
      }
    };
    loadUserRoleAndStatus();
  }, [user]);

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
        // Si es administrador o vendedor, ve todo. Si no, solo ve las asociadas a su email.
        if (isAdmin || isVendedor || data.cliente?.email?.toLowerCase() === user.email?.toLowerCase()) {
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
    if (!isAdmin && !isVendedor) return; // Solo el personal autorizado puede ver precios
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

  // Fetch Users from Firestore (Only for admins)
  const fetchUsuarios = async () => {
    if (!isAdmin) return;
    setUsuariosLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, 'usuarios'));
      const list: UsuarioDoc[] = [];
      querySnapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as UsuarioDoc);
      });
      setUsuarios(list);
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setUsuariosLoading(false);
    }
  };

  // Create User and notify n8n
  const handleCreateUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail || !newUserPassword) {
      setModalMessage({
        title: 'Campos Incompletos',
        text: 'Por favor, completa todos los campos del formulario.',
        type: 'error'
      });
      return;
    }

    setCreatingUser(true);
    try {
      const emailLower = newUserEmail.toLowerCase().trim();
      
      // 0. Crear el usuario en Firebase Authentication (mediante instancia temporal para no cerrar sesión)
      const firebaseConfig = {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
      };

      const tempApp = initializeApp(firebaseConfig, `TempApp_${Date.now()}`);
      const tempAuth = getAuth(tempApp);
      try {
        await createUserWithEmailAndPassword(tempAuth, emailLower, newUserPassword);
        await signOut(tempAuth);
      } catch (authErr: any) {
        console.error('Error creating user in Firebase Auth:', authErr);
        // Si el usuario ya existe en Auth (por ejemplo, se borró de firestore pero no de auth), podemos continuar
        if (authErr.code !== 'auth/email-already-in-use') {
          throw new Error('Error al registrar credenciales en Firebase Authentication: ' + authErr.message);
        }
      } finally {
        await deleteApp(tempApp);
      }

      // 1. Guardar en Firestore colección 'usuarios'
      const userRef = doc(db, 'usuarios', emailLower);
      const userData = {
        nombre: newUserName,
        email: emailLower,
        rol: newUserRole,
        estado: 'pendiente' as const,
        cambiarPassword: true, // Obliga a cambiar contraseña en primer acceso
      };
      
      await setDoc(userRef, userData);

      // Generar plantilla de correo HTML
      const emailHtml = `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; padding: 30px; border: 1px solid #334155; border-radius: 12px; background-color: #0f172a; color: #f8fafc;">
          <div style="text-align: center; margin-bottom: 20px;">
            <h1 style="color: #f97316; font-size: 24px; margin: 0; text-transform: uppercase; letter-spacing: 1px;">Metalduo SPA</h1>
            <p style="color: #94a3b8; font-size: 14px; margin: 5px 0 0 0;">Panel de Control Administrativo</p>
          </div>
          
          <hr style="border: 0; border-top: 1px solid #334155; margin: 20px 0;" />
          
          <p style="font-size: 16px; line-height: 1.6; color: #cbd5e1;">Hola <strong>${newUserName}</strong>,</p>
          
          <p style="font-size: 15px; line-height: 1.6; color: #cbd5e1;">Se ha registrado tu acceso al sistema de administración de Metalduo con el rol de <strong style="color: #38bdf8; text-transform: capitalize;">${newUserRole}</strong>.</p>
          
          <div style="background-color: #1e293b; border: 1px solid #334155; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <h3 style="color: #f8fafc; margin-top: 0; margin-bottom: 15px; font-size: 16px;">Tus credenciales de ingreso:</h3>
            <p style="margin: 8px 0; font-size: 14px; color: #cbd5e1;"><strong>Correo:</strong> ${emailLower}</p>
            <p style="margin: 8px 0; font-size: 14px; color: #cbd5e1;">
              <strong>Contraseña temporal:</strong> 
              <code style="background-color: #0f172a; color: #f97316; padding: 4px 8px; border-radius: 4px; font-family: monospace; font-size: 15px; font-weight: bold; border: 1px solid #334155;">${newUserPassword}</code>
            </p>
          </div>
          
          <div style="background-color: rgba(249, 115, 22, 0.1); border-left: 4px solid #f97316; padding: 15px; border-radius: 4px; margin: 25px 0;">
            <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #ffedd5;">
              ⚠️ <strong>Importante:</strong> Al ingresar por primera vez, el sistema te obligará a cambiar esta contraseña inicial por una segura y personal de tu elección.
            </p>
          </div>
          
          <div style="text-align: center; margin: 30px 0 20px 0;">
            <a href="${typeof window !== 'undefined' ? window.location.origin : ''}/admin" style="background-color: #f97316; color: #ffffff; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(249, 115, 22, 0.25);">
              Acceder al Sistema
            </a>
          </div>
          
          <hr style="border: 0; border-top: 1px solid #334155; margin: 25px 0 20px 0;" />
          
          <p style="font-size: 12px; color: #64748b; text-align: center; margin: 0;">
            Este es un correo automático. Por favor no respondas directamente a este mensaje.
          </p>
        </div>
      `;

      // 2. Disparar el webhook de n8n
      const webhookUrl = process.env.NEXT_PUBLIC_N8N_CREATE_USER_WEBHOOK;
      if (webhookUrl) {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: emailLower,
            subject: 'Bienvenido a Metalduo - Acceso al Sistema',
            html: emailHtml,
            // Adicionales por si el workflow de n8n quiere registrar el usuario en Firebase Auth usando estos campos
            nombre: newUserName,
            password: newUserPassword,
            rol: newUserRole
          }),
        });
      } else {
        console.warn('URL de webhook de n8n no configurada.');
      }

      setModalMessage({
        title: 'Usuario Creado',
        text: `El usuario ${newUserName} fue registrado con éxito y se envió el correo de bienvenida vía n8n.`,
        type: 'success'
      });
      
      // Limpiar formulario y recargar lista
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('metalduo');
      setNewUserRole('vendedor');
      fetchUsuarios();
    } catch (err: any) {
      console.error('Error al crear usuario:', err);
      setModalMessage({
        title: 'Error de Registro',
        text: 'Ocurrió un error al registrar el usuario: ' + err.message,
        type: 'error'
      });
    } finally {
      setCreatingUser(false);
    }
  };

  // Actualizar usuario en Firestore
  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      const userRef = doc(db, 'usuarios', editingUser.id);
      await updateDoc(userRef, {
        nombre: editUserName,
        rol: editUserRole,
        estado: editUserEstado,
        cambiarPassword: editUserCambiarPassword
      });
      setModalMessage({
        title: 'Usuario Actualizado',
        text: `El usuario ${editUserName} fue modificado con éxito.`,
        type: 'success'
      });
      setEditingUser(null);
      fetchUsuarios();
    } catch (err: any) {
      console.error('Error al actualizar usuario:', err);
      setModalMessage({
        title: 'Error de Actualización',
        text: 'Error al actualizar: ' + err.message,
        type: 'error'
      });
    }
  };

  // Eliminar usuario de Firestore
  const handleDeleteUser = async (usr: UsuarioDoc) => {
    setModalMessage({
      title: 'Confirmar Eliminación',
      text: `¿Estás seguro de que deseas eliminar permanentemente a ${usr.nombre} (${usr.email})? Esta acción no se puede deshacer en Firestore.`,
      type: 'confirm',
      onConfirm: async () => {
        try {
          const userRef = doc(db, 'usuarios', usr.id);
          await deleteDoc(userRef);
          setModalMessage({
            title: 'Usuario Eliminado',
            text: 'Usuario eliminado con éxito de la base de datos.',
            type: 'success'
          });
          setEditingUser(null);
          fetchUsuarios();
        } catch (err: any) {
          console.error('Error al eliminar usuario:', err);
          setModalMessage({
            title: 'Error al Eliminar',
            text: 'Error al eliminar: ' + err.message,
            type: 'error'
          });
        }
      }
    });
  };

  // Reenviar correo de bienvenida vía n8n
  const handleResendWelcomeEmail = async (usr: UsuarioDoc) => {
    setModalMessage({
      title: 'Confirmar Reenvío',
      text: `¿Deseas reenviar el correo de bienvenida a ${usr.nombre} (${usr.email})? Se restablecerá su clave temporal a 'metalduo' y se le obligará a cambiarla al ingresar.`,
      type: 'confirm',
      onConfirm: async () => {
        try {
          // 1. Restablecer flags en Firestore
          const userRef = doc(db, 'usuarios', usr.id);
          await updateDoc(userRef, {
            cambiarPassword: true,
            estado: 'pendiente'
          });

          // 2. Generar plantilla HTML
          const emailHtml = `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; padding: 30px; border: 1px solid #334155; border-radius: 12px; background-color: #0f172a; color: #f8fafc;">
              <div style="text-align: center; margin-bottom: 20px;">
                <h1 style="color: #f97316; font-size: 24px; margin: 0; text-transform: uppercase; letter-spacing: 1px;">Metalduo SPA</h1>
                <p style="color: #94a3b8; font-size: 14px; margin: 5px 0 0 0;">Panel de Control Administrativo</p>
              </div>
              
              <hr style="border: 0; border-top: 1px solid #334155; margin: 20px 0;" />
              
              <p style="font-size: 16px; line-height: 1.6; color: #cbd5e1;">Hola <strong>${usr.nombre}</strong>,</p>
              
              <p style="font-size: 15px; line-height: 1.6; color: #cbd5e1;">Se ha reenviado tu invitación de acceso al sistema de administración de Metalduo con el rol de <strong style="color: #38bdf8; text-transform: capitalize;">${usr.rol}</strong>.</p>
              
              <div style="background-color: #1e293b; border: 1px solid #334155; padding: 20px; border-radius: 8px; margin: 25px 0;">
                <h3 style="color: #f8fafc; margin-top: 0; margin-bottom: 15px; font-size: 16px;">Tus credenciales de ingreso:</h3>
                <p style="margin: 8px 0; font-size: 14px; color: #cbd5e1;"><strong>Correo:</strong> ${usr.email}</p>
                <p style="margin: 8px 0; font-size: 14px; color: #cbd5e1;">
                  <strong>Contraseña temporal:</strong> 
                  <code style="background-color: #0f172a; color: #f97316; padding: 4px 8px; border-radius: 4px; font-family: monospace; font-size: 15px; font-weight: bold; border: 1px solid #334155;">metalduo</code>
                </p>
              </div>
              
              <div style="background-color: rgba(249, 115, 22, 0.1); border-left: 4px solid #f97316; padding: 15px; border-radius: 4px; margin: 25px 0;">
                <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #ffedd5;">
                  ⚠️ <strong>Importante:</strong> Al ingresar, el sistema te obligará a cambiar esta contraseña inicial por una segura y personal de tu elección.
                </p>
              </div>
              
              <div style="text-align: center; margin: 30px 0 20px 0;">
                <a href="${typeof window !== 'undefined' ? window.location.origin : ''}/admin" style="background-color: #f97316; color: #ffffff; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(249, 115, 22, 0.25);">
                  Acceder al Sistema
                </a>
              </div>
              
              <hr style="border: 0; border-top: 1px solid #334155; margin: 25px 0 20px 0;" />
              
              <p style="font-size: 12px; color: #64748b; text-align: center; margin: 0;">
                Este es un correo automático. Por favor no respondas directamente a este mensaje.
              </p>
            </div>
          `;

          // 3. Llamar al webhook
          const webhookUrl = process.env.NEXT_PUBLIC_N8N_CREATE_USER_WEBHOOK;
          if (webhookUrl) {
            await fetch(webhookUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                to: usr.email,
                subject: 'Reenvío: Bienvenido a Metalduo - Acceso al Sistema',
                html: emailHtml,
                nombre: usr.nombre,
                password: 'metalduo',
                rol: usr.rol
              }),
            });
            setModalMessage({
              title: 'Reenvío Exitoso',
              text: 'Correo de bienvenida reenviado con éxito.',
              type: 'success'
            });
          } else {
            setModalMessage({
              title: 'Error de Configuración',
              text: 'Error: URL del webhook n8n no configurada. Por favor, asegúrate de que NEXT_PUBLIC_N8N_CREATE_USER_WEBHOOK esté definida y el servidor de desarrollo haya sido reiniciado.',
              type: 'error'
            });
          }
          fetchUsuarios();
        } catch (err: any) {
          console.error('Error al reenviar correo:', err);
          setModalMessage({
            title: 'Error de Reenvío',
            text: 'Error: ' + err.message,
            type: 'error'
          });
        }
      }
    });
  };

  useEffect(() => {
    if (user) {
      fetchLeads();
      fetchPrecios();
    }
  }, [user, user?.email, role]);

  useEffect(() => {
    if (activeTab === 'usuarios') {
      fetchUsuarios();
    }
  }, [activeTab]);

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

  // Actualizar contraseña obligatoria en primer ingreso
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePasswordError('');
    
    if (newPasswordVal.length < 6) {
      setChangePasswordError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (newPasswordVal !== confirmPasswordVal) {
      setChangePasswordError('Las contraseñas no coinciden.');
      return;
    }

    if (!auth.currentUser) {
      setChangePasswordError('No se pudo encontrar el usuario autenticado.');
      return;
    }

    setChangingPassword(true);
    try {
      // 1. Actualizar contraseña en Firebase Auth
      await updatePassword(auth.currentUser, newPasswordVal);

      // 2. Actualizar estado en Firestore
      const emailLower = auth.currentUser.email?.toLowerCase() || '';
      const userRef = doc(db, 'usuarios', emailLower);
      await updateDoc(userRef, {
        cambiarPassword: false,
        estado: 'activo'
      });

      setModalMessage({
        title: 'Contraseña Actualizada',
        text: 'Tu contraseña se ha actualizado correctamente. ¡Bienvenido a Metalduo!',
        type: 'success'
      });
      setMustChangePassword(false);
      setNewPasswordVal('');
      setConfirmPasswordVal('');
    } catch (err: any) {
      console.error('Error al actualizar contraseña:', err);
      setChangePasswordError('Error al actualizar: ' + err.message);
    } finally {
      setChangingPassword(false);
    }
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
      setModalMessage({
        title: 'Entrenamiento IA Guardado',
        text: '¡Excelente! El ejemplo se guardó y la IA aprenderá de este caso en futuras cotizaciones.',
        type: 'success'
      });
    } catch (err) {
      console.error(err);
      setModalMessage({
        title: 'Error de Entrenamiento',
        text: 'Error al guardar el ejemplo de entrenamiento.',
        type: 'error'
      });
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
      setModalMessage({
        title: 'Error al Actualizar Estado',
        text: 'No se pudo actualizar el estado del lead.',
        type: 'error'
      });
    }
  };

  // Guardar tabla de precios y materiales en Firestore
  const handleSavePrecios = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!precios) return;
    setSavingPrecios(true);
    try {
      await setDoc(doc(db, 'configuracion', 'precios'), precios);
      setModalMessage({
        title: 'Precios Guardados',
        text: 'Configuración de precios y materiales guardada con éxito en la nube.',
        type: 'success'
      });
    } catch (err) {
      console.error(err);
      setModalMessage({
        title: 'Error al Guardar Precios',
        text: 'Ocurrió un error al guardar la configuración.',
        type: 'error'
      });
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

  // ──────── PANTALLA CAMBIO DE CONTRASEÑA OBLIGATORIO ────────
  if (mustChangePassword) {
    return (
      <>
        <Navbar />
        <main className={styles.loginMain}>
          <div className="grid-bg" aria-hidden="true" />
          <div className={`card ${styles.loginCard}`}>
            <h2 style={{ color: 'var(--orange)', textAlign: 'center' }}>🔑 Cambiar Contraseña</h2>
            <p className={styles.loginSubtitle}>
              Detectamos que es tu primer ingreso con una contraseña temporal. Por seguridad, debes definir una nueva contraseña.
            </p>

            {changePasswordError && <div className={styles.loginError}>{changePasswordError}</div>}

            <form onSubmit={handleChangePassword} className={styles.loginForm}>
              <div className="form-group">
                <label className="form-label" htmlFor="change-new-password">Nueva Contraseña</label>
                <input
                  id="change-new-password"
                  type="password"
                  className="form-input"
                  placeholder="Mínimo 6 caracteres"
                  required
                  value={newPasswordVal}
                  onChange={(e) => setNewPasswordVal(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="change-confirm-password">Confirmar Nueva Contraseña</label>
                <input
                  id="change-confirm-password"
                  type="password"
                  className="form-input"
                  placeholder="Repite la nueva contraseña"
                  required
                  value={confirmPasswordVal}
                  onChange={(e) => setConfirmPasswordVal(e.target.value)}
                />
              </div>

              <button 
                type="submit" 
                className="btn-primary" 
                style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }} 
                disabled={changingPassword}
              >
                {changingPassword ? 'Actualizando...' : 'Actualizar y Entrar'}
              </button>
            </form>

            <button 
              type="button" 
              onClick={handleLogout} 
              className="btn-secondary" 
              style={{ width: '100%', justifyContent: 'center', marginTop: '4px' }}
            >
              Cancelar y Salir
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
                <span className={`badge ${(isAdmin || isVendedor) ? 'badge-blue' : ''}`}>
                  {isSuperAdmin ? 'Super Admin' : isAdmin ? 'Administrador' : isVendedor ? 'Vendedor' : 'Cliente'}
                </span>
                <h1>{(isAdmin || isVendedor) ? 'Panel de ' : 'Mis '}<span className="text-gradient">{(isAdmin || isVendedor) ? 'Control' : 'Cotizaciones'}</span></h1>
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
                {(isAdmin || isVendedor) ? '📥 Cotizaciones y Leads' : '📋 Historial de Mis Cotizaciones'}
              </button>
              {(isAdmin || isVendedor) && (
                <button 
                  className={`${styles.tabBtn} ${activeTab === 'precios' ? styles.tabBtnActive : ''}`}
                  onClick={() => setActiveTab('precios')}
                >
                  ⚙️ Precios Base y Materiales
                </button>
              )}
              {isAdmin && (
                <button 
                  className={`${styles.tabBtn} ${activeTab === 'usuarios' ? styles.tabBtnActive : ''}`}
                  onClick={() => setActiveTab('usuarios')}
                >
                  👥 Gestionar Usuarios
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

          {/* TAB 3: GESTIÓN DE USUARIOS */}
          {activeTab === 'usuarios' && isAdmin && (
            <div className={styles.usuariosLayout}>
              {/* Listado de usuarios */}
              <div className={`card ${styles.usuariosCard}`}>
                <div className={styles.cardHeader}>
                  <h2>Usuarios Registrados</h2>
                  <span className="badge">{usuarios.length} usuarios</span>
                </div>
                {usuariosLoading ? (
                  <p>Cargando lista de usuarios...</p>
                ) : usuarios.length === 0 ? (
                  <div className={styles.emptyState}>
                    <p>No hay otros usuarios registrados en el sistema todavía.</p>
                  </div>
                ) : (
                  <div className={styles.usuariosList}>
                    {/* Super Admin hardcoded display */}
                    <div className={styles.usuarioRow}>
                      <div className={styles.usuarioMeta}>
                        <span className={styles.usuarioName}>Super Administrador (Taller)</span>
                        <span className={styles.usuarioEmail}>{adminEmail}</span>
                      </div>
                      <div className={styles.usuarioBadges}>
                        <span className={`${styles.badgeRol} ${styles.badgeRol_admin}`}>Admin</span>
                        <span className={`${styles.badgeEstado} ${styles.badgeEstado_activo}`}>Activo</span>
                      </div>
                    </div>
                    {usuarios
                      .filter(u => u.email?.toLowerCase() !== adminEmail.toLowerCase())
                      .map((usr) => (
                        <div key={usr.id} className={styles.usuarioRow}>
                          <div className={styles.usuarioMeta}>
                            <span className={styles.usuarioName}>{usr.nombre}</span>
                            <span className={styles.usuarioEmail}>{usr.email}</span>
                          </div>
                          <div className={styles.usuarioBadges}>
                            <span className={`${styles.badgeRol} ${styles['badgeRol_' + usr.rol]}`}>
                              {usr.rol}
                            </span>
                            <span className={`${styles.badgeEstado} ${styles['badgeEstado_' + usr.estado]}`}>
                              {usr.estado}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUser(usr);
                                setEditUserName(usr.nombre);
                                setEditUserRole(usr.rol);
                                setEditUserEstado(usr.estado);
                                setEditUserCambiarPassword((usr as any).cambiarPassword || false);
                              }}
                              className="btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                            >
                              ✏️ Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResendWelcomeEmail(usr)}
                              className="btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '0.78rem', borderColor: 'var(--orange-light)', color: 'var(--orange-light)' }}
                            >
                              ✉️ Reenviar
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Formulario de edición o creación */}
              <div className={`card ${styles.usuariosCard}`}>
                {editingUser ? (
                  <>
                    <h2>Editar Usuario</h2>
                    <p className={styles.cardDesc} style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                      Modifica los permisos o el estado de <strong>{editingUser.email}</strong>.
                    </p>

                    <form onSubmit={handleUpdateUser} className={styles.loginForm}>
                      <div className="form-group">
                        <label className="form-label" htmlFor="edit-username">Nombre Completo</label>
                        <input
                          id="edit-username"
                          type="text"
                          className="form-input"
                          required
                          value={editUserName}
                          onChange={(e) => setEditUserName(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="edit-userrole">Rol del Usuario</label>
                        <select
                          id="edit-userrole"
                          className="form-input"
                          value={editUserRole}
                          onChange={(e) => setEditUserRole(e.target.value as any)}
                          style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                        >
                          <option value="vendedor">Vendedor / Ejecutante (Acceso a leads y precios)</option>
                          <option value="admin">Administrador (Acceso total + gestión de usuarios)</option>
                          <option value="cliente">Cliente (Solo consulta de historial propio)</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="edit-userestado">Estado de la Cuenta</label>
                        <select
                          id="edit-userestado"
                          className="form-input"
                          value={editUserEstado}
                          onChange={(e) => setEditUserEstado(e.target.value as any)}
                          style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                        >
                          <option value="pendiente">Pendiente (Debe cambiar contraseña inicial)</option>
                          <option value="activo">Activo (Acceso habilitado)</option>
                        </select>
                      </div>

                      <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                        <input
                          id="edit-usercambiarpassword"
                          type="checkbox"
                          checked={editUserCambiarPassword}
                          onChange={(e) => setEditUserCambiarPassword(e.target.checked)}
                          style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                        />
                        <label htmlFor="edit-usercambiarpassword" style={{ cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          Forzar cambio de contraseña en próximo acceso
                        </label>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                        <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                          Guardar Cambios
                        </button>
                        <button 
                          type="button" 
                          onClick={() => setEditingUser(null)} 
                          className="btn-secondary"
                          style={{ justifyContent: 'center' }}
                        >
                          Cancelar
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteUser(editingUser)}
                        className="btn-secondary"
                        style={{
                          width: '100%',
                          justifyContent: 'center',
                          marginTop: '12px',
                          borderColor: '#ef4444',
                          color: '#ef4444',
                          background: 'rgba(239, 68, 68, 0.05)'
                        }}
                      >
                        🗑️ Eliminar Usuario
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <h2>Agregar Nuevo Usuario</h2>
                    <p className={styles.cardDesc} style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                      El usuario recibirá un correo con su contraseña inicial para poder acceder al sistema.
                    </p>

                    <form onSubmit={handleCreateUsuario} className={styles.loginForm}>
                      <div className="form-group">
                        <label className="form-label" htmlFor="new-username">Nombre Completo</label>
                        <input
                          id="new-username"
                          type="text"
                          className="form-input"
                          placeholder="Ej: Juan Pérez"
                          required
                          value={newUserName}
                          onChange={(e) => setNewUserName(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="new-useremail">Correo Electrónico</label>
                        <input
                          id="new-useremail"
                          type="email"
                          className="form-input"
                          placeholder="correo@ejemplo.com"
                          required
                          value={newUserEmail}
                          onChange={(e) => setNewUserEmail(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="new-userpassword">Contraseña Inicial</label>
                        <input
                          id="new-userpassword"
                          type="text"
                          className="form-input"
                          placeholder="Ej: Metalduo2026*"
                          required
                          value={newUserPassword}
                          onChange={(e) => setNewUserPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ marginTop: '8px', padding: '6px 12px', fontSize: '0.75rem', alignSelf: 'flex-start' }}
                          onClick={() => {
                            const randomPass = Math.random().toString(36).slice(-8) + 'Md*';
                            setNewUserPassword(randomPass);
                          }}
                        >
                          🎲 Generar Contraseña Aleatoria
                        </button>
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="new-userrole">Rol del Usuario</label>
                        <select
                          id="new-userrole"
                          className="form-input"
                          value={newUserRole}
                          onChange={(e) => setNewUserRole(e.target.value as any)}
                          style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                        >
                          <option value="vendedor">Vendedor / Ejecutante (Acceso a leads y precios)</option>
                          <option value="admin">Administrador (Acceso total + gestión de usuarios)</option>
                          <option value="cliente">Cliente (Solo consulta de historial propio)</option>
                        </select>
                      </div>

                      <button 
                        type="submit" 
                        className="btn-primary" 
                        style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }} 
                        disabled={creatingUser}
                      >
                        {creatingUser ? 'Registrando y notificando...' : 'Crear y Enviar Correo'}
                      </button>
                    </form>

                    <div className={styles.n8nIndicator}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                      <span>Integrado con webhook de n8n para envío automático de emails.</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />

      {/* Custom Modal */}
      {modalMessage && (
        <div className={styles.modalOverlay}>
          <div className={`card ${styles.modalCard}`}>
            <h3>
              {modalMessage.type === 'error' ? '❌' : modalMessage.type === 'success' ? '✅' : modalMessage.type === 'confirm' ? '❓' : 'ℹ️'}{' '}
              {modalMessage.title}
            </h3>
            <p>{modalMessage.text}</p>
            <div className={styles.modalButtons}>
              {modalMessage.type === 'confirm' ? (
                <>
                  <button 
                    onClick={() => {
                      if (modalMessage.onConfirm) modalMessage.onConfirm();
                      setModalMessage(null);
                    }} 
                    className="btn-primary"
                  >
                    Confirmar
                  </button>
                  <button onClick={() => setModalMessage(null)} className="btn-secondary">
                    Cancelar
                  </button>
                </>
              ) : (
                <button onClick={() => setModalMessage(null)} className="btn-primary">
                  Aceptar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

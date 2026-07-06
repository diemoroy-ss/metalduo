'use client';
import { useState } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import styles from './page.module.css';

export default function ContactoPage() {
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulación de envío
    setTimeout(() => setSent(true), 1000);
  };

  return (
    <>
      <Navbar />
      <main className={styles.main}>
        <div className="technical-grid" />
        
        <section className={styles.contactSection}>
          <div className="container">
            <div className={styles.layout}>
              
              {/* Columna Izquierda — Info */}
              <div className={styles.infoCol}>
                <span className="label label-copper animate-fade-in">Hablemos</span>
                <h1 className={`${styles.title} animate-reveal-up delay-100`}>
                  Inicia tu <br/>
                  <em className="t-serif t-copper" style={{ textTransform: 'none' }}>proyecto.</em>
                </h1>
                
                <div className={`${styles.details} animate-fade-in delay-300`}>
                  <div className={styles.detailGroup}>
                    <span className={styles.detailLabel}>Taller y Oficinas</span>
                    <p className={styles.detailText}>Sector Industrial Quilicura<br/>Región Metropolitana, Chile</p>
                  </div>
                  
                  <div className={styles.detailGroup}>
                    <span className={styles.detailLabel}>Contacto Directo</span>
                    <a href="tel:+56912345678" className={styles.detailLink}>+56 9 XXXX XXXX</a>
                    <a href="mailto:contacto@metalduo.cl" className={styles.detailLink}>contacto@metalduo.cl</a>
                  </div>
                  
                  <div className={styles.detailGroup}>
                    <span className={styles.detailLabel}>Horario Operativo</span>
                    <p className={styles.detailText}>Lunes a Viernes<br/>08:00 — 18:00 hrs</p>
                  </div>
                </div>
              </div>

              {/* Columna Derecha — Formulario */}
              <div className={`${styles.formCol} animate-fade-in delay-400`}>
                <div className={styles.formCard}>
                  {sent ? (
                    <div className={styles.successState}>
                      <span className={styles.successIcon}>✓</span>
                      <h3>Mensaje Enviado</h3>
                      <p>Hemos recibido tu consulta. Nuestro equipo técnico se pondrá en contacto contigo a la brevedad.</p>
                      <button className="btn-outline" onClick={() => setSent(false)} style={{ marginTop: '24px' }}>
                        Enviar otro mensaje
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className={styles.form}>
                      <div className="form-group">
                        <label className="form-label" htmlFor="name">Nombre / Empresa</label>
                        <input id="name" type="text" className="form-input" required placeholder="Ej: Metalúrgica Sur" />
                      </div>
                      
                      <div className={styles.formRow}>
                        <div className="form-group">
                          <label className="form-label" htmlFor="email">Email Corporativo</label>
                          <input id="email" type="email" className="form-input" required placeholder="correo@empresa.cl" />
                        </div>
                        <div className="form-group">
                          <label className="form-label" htmlFor="phone">Teléfono</label>
                          <input id="phone" type="tel" className="form-input" placeholder="+56 9 XXXX XXXX" />
                        </div>
                      </div>
                      
                      <div className="form-group">
                        <label className="form-label" htmlFor="service">Servicio de Interés</label>
                        <select id="service" className="form-select">
                          <option>Proyecto Integral (Múltiples servicios)</option>
                          <option>Corte Plasma CNC</option>
                          <option>Plegadora Hidráulica</option>
                          <option>Pintura Electrostática</option>
                          <option>Soldadura MIG / TIG</option>
                          <option>Otro</option>
                        </select>
                      </div>
                      
                      <div className="form-group">
                        <label className="form-label" htmlFor="message">Detalles Técnicos del Proyecto</label>
                        <textarea 
                          id="message" 
                          className="form-textarea" 
                          required 
                          placeholder="Describe brevemente los materiales, espesores, cantidades o requerimientos específicos..."
                        />
                      </div>
                      
                      <button type="submit" className="btn-primary" style={{ marginTop: '16px' }}>
                        Enviar Requerimiento
                      </button>
                    </form>
                  )}
                </div>
              </div>
              
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}

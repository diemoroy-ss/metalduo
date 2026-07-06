'use client';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import styles from './page.module.css';

const timeline = [
  { year: '2014', title: 'Fundación', desc: 'Nace Metalduo como un pequeño taller de soldadura en Quilicura.' },
  { year: '2017', title: 'Expansión CNC', desc: 'Incorporamos tecnología de corte por plasma CNC, ampliando nuestra capacidad productiva.' },
  { year: '2020', title: 'Planta de Pintura', desc: 'Inauguramos nuestra línea de pintura electrostática al horno.' },
  { year: '2023', title: 'Modernización', desc: 'Renovamos maquinaria y comenzamos la integración de IA en presupuestos.' },
];

export default function NosotrosPage() {
  return (
    <>
      <Navbar />
      <main className={styles.main}>
        {/* Header Editorial con Quote */}
        <header className={styles.header}>
          <div className="technical-grid" />
          <div className="container">
            <div className={styles.headerInner}>
              <span className="label label-copper animate-fade-in">Nuestra Historia</span>
              
              <div className={`${styles.quoteWrap} animate-reveal-up delay-100`}>
                <h1 className={styles.quoteTitle}>
                  "No solo transformamos acero. Construimos la base de la <span className="t-serif t-copper" style={{ textTransform: 'none' }}>industria chilena.</span>"
                </h1>
              </div>

              <div className={styles.headerLayout}>
                <div className={`${styles.headerDesc} animate-fade-in delay-300`}>
                  <p>Metalduo SPA nace de la necesidad de ofrecer un servicio metalmecánico verdaderamente integral. Entendimos que la industria perdía tiempo coordinando el corte con un proveedor, el plegado con otro y la pintura con un tercero.</p>
                  <p>Hoy, nuestro taller en Quilicura centraliza todas estas etapas bajo estrictos controles de calidad.</p>
                </div>
                <div className={`${styles.headerStats} animate-fade-in delay-400`}>
                  <div className={styles.statLine}>
                    <span className={styles.statNum}>10</span>
                    <span className={styles.statLabel}>Años de<br/>Experiencia</span>
                  </div>
                  <div className={styles.statLine}>
                    <span className={styles.statNum}>1.2K</span>
                    <span className={styles.statLabel}>Metros<br/>Cuadrados</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Timeline Horizontal */}
        <section className={styles.timelineSection}>
          <div className="container">
            <div className={styles.timelineTrack}>
              <div className={styles.timelineLine} />
              {timeline.map((item, idx) => (
                <div 
                  key={item.year} 
                  className={`${styles.timeNode} animate-reveal-up`}
                  style={{ animationDelay: `${idx * 0.15}s` }}
                >
                  <span className={styles.timeYear}>{item.year}</span>
                  <div className={styles.timeDot} />
                  <h3 className={styles.timeTitle}>{item.title}</h3>
                  <p className={styles.timeDesc}>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Imagen Full Width con parallax simulado */}
        <section className={styles.imageSection}>
          <div className={styles.fullImage}>
            <Image 
              src="/images/hero_workshop.png" 
              alt="Instalaciones Metalduo" 
              fill 
              style={{ objectFit: 'cover' }}
            />
          </div>
        </section>

        {/* Valores */}
        <section className={styles.valuesSection}>
          <div className="container">
            <div className={styles.valuesLayout}>
              <div className={styles.valuesHead}>
                <span className="label">Manifiesto</span>
                <h2 className={styles.valuesTitle}>Nuestros Valores</h2>
              </div>
              <div className={styles.valuesList}>
                <div className={styles.valueItem}>
                  <span className={styles.valueNum}>01</span>
                  <div>
                    <h3>Precisión Técnica</h3>
                    <p>No hay margen para el "más o menos". Cada milímetro cuenta en el resultado final.</p>
                  </div>
                </div>
                <div className={styles.valueItem}>
                  <span className={styles.valueNum}>02</span>
                  <div>
                    <h3>Responsabilidad</h3>
                    <p>Los plazos de entrega son compromisos inamovibles. Tu cadena de producción no se detiene por nosotros.</p>
                  </div>
                </div>
                <div className={styles.valueItem}>
                  <span className={styles.valueNum}>03</span>
                  <div>
                    <h3>Innovación</h3>
                    <p>Invertimos constantemente en mejor maquinaria y software para optimizar tiempos y costos.</p>
                  </div>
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

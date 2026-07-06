'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import styles from './page.module.css';

const services = [
  {
    id: 'plasma',
    num: '01',
    title: 'Corte Plasma CNC',
    desc: 'Corte de alta precisión para chapas metálicas de acero carbono, acero inoxidable y aluminio. Capacidad para diseños complejos, perfiles industriales y piezas a medida.',
    specs: [
      { label: 'Materiales', value: 'Acero Carbono, Inoxidable, Aluminio' },
      { label: 'Espesor Máx', value: '25mm' },
      { label: 'Área de Trabajo', value: '1500 x 3000 mm' },
      { label: 'Precisión', value: '± 0.2 mm' }
    ]
  },
  {
    id: 'guillotina',
    num: '02',
    title: 'Guillotina',
    desc: 'Corte rectilíneo rápido y eficiente para dimensionado de chapas. Ideal para preparación de material antes del plegado o soldadura, garantizando bordes sin rebabas.',
    specs: [
      { label: 'Materiales', value: 'Acero Carbono, Inoxidable, Galvanizado' },
      { label: 'Espesor Máx', value: '6mm (Acero)' },
      { label: 'Largo Máx', value: '3000 mm' },
      { label: 'Acabado', value: 'Limpio, sin escoria' }
    ]
  },
  {
    id: 'plegadora',
    num: '03',
    title: 'Plegadora Hidráulica',
    desc: 'Conformado y doblado de metales con tonelaje industrial. Logramos ángulos exactos y consistentes para bandejas, perfiles C, Z y piezas estructurales.',
    specs: [
      { label: 'Capacidad', value: '100 Toneladas' },
      { label: 'Largo Máx', value: '3000 mm' },
      { label: 'Espesor Máx', value: '8mm' },
      { label: 'Control', value: 'Numérico Computarizado (CNC)' }
    ]
  },
  {
    id: 'pintura',
    num: '04',
    title: 'Pintura Electrostática',
    desc: 'Recubrimiento en polvo termoendurecible curado en horno. Proporciona una capa altamente resistente a la corrosión, impactos y rayos UV con un acabado estético superior.',
    specs: [
      { label: 'Colores', value: 'Carta RAL completa' },
      { label: 'Texturas', value: 'Liso, texturizado, microtexturizado' },
      { label: 'Horno', value: 'Hasta 6 metros de largo' },
      { label: 'Aplicaciones', value: 'Interior y Exterior' }
    ]
  },
  {
    id: 'mig',
    num: '05',
    title: 'Soldadura MIG',
    desc: 'Soldadura por arco con gas protector y alambre consumible. Ofrece alta tasa de deposición y velocidad, ideal para estructuras pesadas, marcos y producción en serie.',
    specs: [
      { label: 'Tipo', value: 'GMAW (Gas Metal Arc Welding)' },
      { label: 'Materiales', value: 'Acero Carbono, Aluminio' },
      { label: 'Uso ideal', value: 'Estructuras industriales, maestranza' },
      { label: 'Gases', value: 'Argón, CO2, Mezclas' }
    ]
  },
  {
    id: 'tig',
    num: '06',
    title: 'Soldadura TIG',
    desc: 'Soldadura de máxima calidad y precisión mediante electrodo de tungsteno no consumible. Genera un cordón limpio, estético y libre de salpicaduras.',
    specs: [
      { label: 'Tipo', value: 'GTAW (Gas Tungsten Arc Welding)' },
      { label: 'Materiales', value: 'Acero Inoxidable, Aluminio, Cobre' },
      { label: 'Uso ideal', value: 'Industria alimentaria, piezas estéticas' },
      { label: 'Ventaja', value: 'Cordón impecable sin escoria' }
    ]
  }
];

export default function ServiciosPage() {
  const [activeAccordion, setActiveAccordion] = useState<string | null>('plasma');

  const toggleAccordion = (id: string) => {
    setActiveAccordion(activeAccordion === id ? null : id);
  };

  return (
    <>
      <Navbar />
      <main className={styles.main}>
        {/* Header Editorial */}
        <header className={styles.header}>
          <div className="technical-grid" />
          <div className="container">
            <div className={styles.headerInner}>
              <span className="label label-copper animate-fade-in">Nuestras Capacidades</span>
              <h1 className={`${styles.title} animate-reveal-up delay-100`}>
                <span className={styles.titleLine}>Soluciones</span><br/>
                <span className={styles.titleLine}>
                  <em className="t-serif t-copper" style={{ textTransform: 'none' }}>Técnicas.</em>
                </span>
              </h1>
              <div className={`${styles.headerDesc} animate-fade-in delay-300`}>
                <p>Equipamiento industrial y personal calificado para abarcar todas las etapas de la manufactura metálica. Desde el corte de la materia prima hasta el acabado final.</p>
              </div>
            </div>
          </div>
        </header>

        {/* Accordion de Servicios */}
        <section className={styles.servicesList}>
          <div className="container">
            <div className={styles.accordionContainer}>
              {services.map((service, idx) => (
                <div 
                  key={service.id} 
                  id={service.id} 
                  className={`${styles.accordionItem} ${activeAccordion === service.id ? styles.active : ''} animate-reveal-up`}
                  style={{ animationDelay: `${0.2 + idx * 0.1}s` }}
                >
                  {/* Cabecera Clickable */}
                  <button 
                    className={styles.accordionHeader}
                    onClick={() => toggleAccordion(service.id)}
                    aria-expanded={activeAccordion === service.id}
                  >
                    <span className={styles.accNum}>{service.num}</span>
                    <h2 className={styles.accTitle}>{service.title}</h2>
                    <span className={styles.accIcon} aria-hidden="true">
                      {activeAccordion === service.id ? '−' : '＋'}
                    </span>
                  </button>

                  {/* Contenido Expandible */}
                  <div className={styles.accordionContent}>
                    <div className={styles.accInner}>
                      <div className={styles.accGrid}>
                        {/* Columna Izquierda: Descripción */}
                        <div className={styles.accDescCol}>
                          <p className={styles.accDesc}>{service.desc}</p>
                          <Link href="/cotizar" className="btn-outline" style={{ marginTop: '32px' }}>
                            Cotizar este servicio
                          </Link>
                        </div>
                        
                        {/* Columna Derecha: Especificaciones */}
                        <div className={styles.accSpecsCol}>
                          <h3 className={styles.specsTitle}>Especificaciones Técnicas</h3>
                          <ul className={styles.specsList}>
                            {service.specs.map((spec, i) => (
                              <li key={i} className={styles.specItem}>
                                <span className={styles.specLabel}>{spec.label}</span>
                                <span className={styles.specValue}>{spec.value}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section Modular */}
        <section className={styles.ctaModule}>
          <div className="container">
            <div className={styles.ctaCard}>
              <h2 className={styles.ctaTitle}>¿Tienes un proyecto integral?</h2>
              <p className={styles.ctaDesc}>Combina nuestros servicios. Evaluamos tu diseño y generamos un presupuesto completo.</p>
              <Link href="/cotizar" className="btn-primary">
                Iniciar Cotización
              </Link>
            </div>
          </div>
        </section>

      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}

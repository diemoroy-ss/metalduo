'use client';
import { useState } from 'react';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import styles from './page.module.css';

const works = [
  { id: 1, cat: 'Soldadura', title: 'Estructura Industrial', img: '/images/work_1.png', size: 'large' },
  { id: 2, cat: 'Corte + Plegado', title: 'Bandeja Inoxidable', img: '/images/work_2.png', size: 'tall' },
  { id: 3, cat: 'Plasma CNC', title: 'Marco Metálico', img: '/images/work_3.png', size: 'square' },
  { id: 4, cat: 'Soldadura MIG', title: 'Módulo Escalera', img: '/images/work_4.png', size: 'wide' },
  { id: 5, cat: 'Plegado + Pintura', title: 'Porta Equipos', img: '/images/work_5.png', size: 'tall' },
  { id: 6, cat: 'Plasma CNC', title: 'Corte Decorativo', img: '/images/work_6.png', size: 'square' },
];

const categories = ['Todos', 'Plasma CNC', 'Corte + Plegado', 'Soldadura', 'Pintura'];

export default function TrabajosPage() {
  const [filter, setFilter] = useState('Todos');

  const filteredWorks = filter === 'Todos' 
    ? works 
    : works.filter(w => w.cat.includes(filter) || (filter === 'Soldadura' && w.cat.includes('Soldadura')));

  return (
    <>
      <Navbar />
      <main className={styles.main}>
        {/* Header Editorial */}
        <header className={styles.header}>
          <div className="technical-grid" />
          <div className="container">
            <div className={styles.headerInner}>
              <span className="label label-copper animate-fade-in">Galería</span>
              <h1 className={`${styles.title} animate-reveal-up delay-100`}>
                <span className={styles.titleLine}>Proyectos</span><br/>
                <span className={styles.titleLine}>
                  <em className="t-serif t-copper" style={{ textTransform: 'none' }}>Ejecutados.</em>
                </span>
              </h1>
              
              {/* Filtros Minimalistas */}
              <div className={`${styles.filters} animate-fade-in delay-300`}>
                {categories.map(cat => (
                  <button 
                    key={cat}
                    onClick={() => setFilter(cat)}
                    className={`${styles.filterBtn} ${filter === cat ? styles.filterActive : ''}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        {/* Masonry Grid real con CSS Columns */}
        <section className={styles.gallery}>
          <div className="container">
            <div className={styles.masonryGrid}>
              {filteredWorks.map((work, idx) => (
                <div 
                  key={work.id} 
                  className={`${styles.masonryItem} animate-reveal-up`}
                  style={{ animationDelay: `${(idx % 5) * 0.1}s` }}
                >
                  <div className={`${styles.workCard} ${styles[work.size]}`}>
                    <Image 
                      src={work.img} 
                      alt={work.title} 
                      fill 
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      style={{ objectFit: 'cover' }}
                    />
                    <div className={styles.workOverlay}>
                      <span className={styles.workCat}>{work.cat}</span>
                      <h3 className={styles.workTitle}>{work.title}</h3>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredWorks.length === 0 && (
              <div className={styles.emptyState}>
                <p>No hay proyectos en esta categoría por el momento.</p>
              </div>
            )}
          </div>
        </section>

      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}

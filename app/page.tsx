'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import styles from './page.module.css';

/* ─────────────── DATA ─────────────── */
const services = [
  { id: 'plasma',    num: '01', title: 'Corte Plasma',            sub: 'CNC · Alta Precisión',   desc: 'Corte milimétrico en acero, aluminio e inoxidable desde geometrías simples hasta perfiles técnicos complejos.', img: '/images/service_plasma.png' },
  { id: 'guillotina',num: '02', title: 'Guillotina',              sub: 'Chapa · Industrial',      desc: 'Corte recto de chapas metálicas en diferentes espesores con acabado limpio y sin rebabas.', img: '/images/service_guillotina.png' },
  { id: 'plegadora', num: '03', title: 'Plegadora Hidráulica',    sub: 'Doblado · Precisión',     desc: 'Doblado de metales con ángulos exactos en acero inox, carbono y aluminio hasta alta capacidad.', img: '/images/service_plegadora.png' },
  { id: 'pintura',   num: '04', title: 'Pintura Electrostática',  sub: 'Powder Coat · Al Horno',  desc: 'Acabado premium duradero y uniforme. Amplio catálogo de colores y texturas con alta resistencia.', img: '/images/service_pintura.png' },
  { id: 'mig',       num: '05', title: 'Soldadura MIG',           sub: 'Estructural · Productiva',desc: 'Alta productividad para estructuras, marcos y piezas industriales en acero carbono y aluminio.', img: '/images/service_mig.png' },
  { id: 'tig',       num: '06', title: 'Soldadura TIG',           sub: 'Precisión · Acabado',     desc: 'Soldadura de precisión para acabados impecables en inoxidable, aluminio y metales delicados.', img: '/images/service_tig.png' },
  { id: 'cilindrado',num: '07', title: 'Cilindrado de Planchas',  sub: 'Curvado · Calandrado',    desc: 'Curvado y cilindrado de planchas, tubos y perfiles metálicos en diversos diámetros y espesores.', img: '/images/work_6.png' },
];

const stats = [
  { value: '500+', label: 'Proyectos ejecutados' },
  { value: '10+',  label: 'Años en el rubro' },
  { value: '07',   label: 'Servicios integrales' },
  { value: '100%', label: 'Garantía de calidad' },
];

const reasons = [
  { roman: 'I',   title: 'Todo en un solo lugar',        desc: 'Desde el corte hasta la pintura final. Sin logística externa ni intermediarios.' },
  { roman: 'II',  title: 'Plazos que se cumplen',        desc: 'Coordinación efectiva y procesos estandarizados que garantizan entregas puntuales.' },
  { roman: 'III', title: 'Asesoría técnica directa',     desc: 'Profesionales que analizan tu proyecto y proponen la mejor solución técnica.' },
  { roman: 'IV',  title: 'Cotización inmediata con IA',  desc: 'Nuestra IA especializada entrega un presupuesto orientativo en minutos.' },
];

const works = [
  { id: 1, title: 'Estructura Industrial', cat: 'Soldadura + Pintura',   img: '/images/work_1.png',  wide: true  },
  { id: 2, title: 'Bandeja Inoxidable',    cat: 'Corte + Plegado',       img: '/images/work_2.png',  wide: false },
  { id: 3, title: 'Marco Metálico',        cat: 'Plasma CNC',            img: '/images/work_3.png',  wide: false },
  { id: 4, title: 'Módulo Escalera',       cat: 'Soldadura MIG',         img: '/images/work_4.png',  wide: true  },
  { id: 5, title: 'Porta Equipos',         cat: 'Plegadora + Pintura',   img: '/images/work_5.png',  wide: false },
];

/* ─────────────── HOOK: Intersection Observer ─────────────── */
function useReveal(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

/* ─────────────── COMPONENT ─────────────── */
export default function HomePage() {
  const heroRef = useRef<HTMLElement>(null);
  const statsReveal = useReveal(0.2);
  const servicesReveal = useReveal(0.1);
  const reasonsReveal = useReveal(0.1);
  const ctaReveal = useReveal(0.2);
  const worksReveal = useReveal(0.1);

  // Parallax on hero text
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const onScroll = () => {
      const y = window.scrollY;
      const el = hero.querySelector<HTMLElement>(`.${styles.heroTextWrap}`);
      if (el) el.style.transform = `translateY(${y * 0.18}px)`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <Navbar />

      {/* ══════ HERO ══════ */}
      <section className={styles.hero} ref={heroRef} aria-label="Hero principal">
        {/* Fondo técnico */}
        <div className={styles.heroTechLines} aria-hidden="true" />

        {/* Imagen de fondo — taller */}
        <div className={styles.heroBgImg} aria-hidden="true">
          <Image
            src="/images/hero_workshop.png"
            alt="Taller Metalduo SPA"
            fill
            priority
            sizes="100vw"
            style={{ objectFit: 'cover', objectPosition: 'center' }}
          />
          {/* Overlay oscuro diagonal */}
          <div className={styles.heroBgOverlay} />
        </div>

        {/* Contenido hero */}
        <div className={`${styles.heroInner} container`}>
          <div className={styles.heroTextWrap}>
            {/* Eyebrow */}
            <div className={`${styles.heroEyebrow} animate-fade-in`}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              <span>Quilicura · Santiago · Chile</span>
            </div>

            {/* Headline — Bebas Neue gigante */}
            <h1 className={`${styles.heroTitle} animate-reveal-up`}>
              <span className={styles.heroLine1}>Metal</span>
              <span className={`${styles.heroLine2} t-copper`}>mecánica</span>
              <span className={styles.heroLine3}>Integral</span>
            </h1>

            {/* Subtítulo — DM Serif Display */}
            <p className={`${styles.heroSub} animate-fade-in delay-300`}>
              Corte plasma, plegado, soldadura y pintura electrostática.<br />
              Un taller. Seis servicios. Un resultado.
            </p>

            {/* CTAs */}
            <div className={`${styles.heroCtas} animate-fade-in delay-500`}>
              <Link href="/cotizar" className="btn-primary" id="hero-cotizar-btn">
                <span>Cotizar con IA</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
                </svg>
              </Link>
              <Link href="/servicios" className={`btn-ghost ${styles.ghostLink}`}>
                <span>Ver servicios</span>
                <span className="arrow" aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* Año — elemento flotante vertical */}
          <div className={styles.heroYear} aria-hidden="true">
            <span className={styles.heroYearText}>EST · 2014</span>
          </div>

          {/* Scroll indicator */}
          <div className={styles.scrollIndicator} aria-hidden="true">
            <div className={styles.scrollLine} />
            <span className={styles.scrollLabel}>SCROLL</span>
          </div>
        </div>
      </section>

      {/* ══════ STATS BAND ══════ */}
      <section className={styles.statsBand} aria-label="Estadísticas">
        <div className="container">
          <div
            ref={statsReveal.ref}
            className={`${styles.statsRow} ${statsReveal.visible ? styles.statsVisible : ''}`}
          >
            {stats.map((s, i) => (
              <div key={s.label} className={styles.statItem} style={{ transitionDelay: `${i * 0.12}s` }}>
                <span className={styles.statValue}>{s.value}</span>
                <span className={styles.statLabel}>{s.label}</span>
                {i < stats.length - 1 && <div className={styles.statDivider} aria-hidden="true" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════ SERVICIOS ══════ */}
      <section className={styles.servicesSection} id="servicios" aria-label="Nuestros servicios">
        <div className="container">
          <div className={styles.servicesMeta}>
            <span className="label label-copper">Capacidades</span>
            <div className={styles.servicesHeadRow}>
              <h2 className={styles.servicesTitle}>Servicios</h2>
              <Link href="/servicios" className="btn-ghost">
                <span>Ver todos</span>
                <span className="arrow" aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          <div
            ref={servicesReveal.ref}
            className={`${styles.servicesGrid} ${servicesReveal.visible ? styles.servicesVisible : ''}`}
          >
            {services.map((s, i) => (
              <Link
                key={s.id}
                href={`/servicios#${s.id}`}
                className={`${styles.serviceCard} ${i === 0 || i === 3 ? styles.serviceCardWide : ''}`}
                style={{ transitionDelay: `${(i % 3) * 0.1}s` }}
              >
                <div className={styles.serviceBgImage} aria-hidden="true">
                  <Image 
                    src={s.img} 
                    alt={s.title} 
                    fill 
                    sizes="(max-width: 768px) 100vw, 500px"
                    style={{ objectFit: 'cover', objectPosition: 'center' }}
                  />
                  <div className={styles.serviceBgOverlay} />
                </div>
                <span className={styles.serviceNum}>{s.num}</span>
                <div className={styles.serviceBody}>
                  <div className={styles.serviceSubLabel}>{s.sub}</div>
                  <h3 className={styles.serviceTitle}>{s.title}</h3>
                  <p className={styles.serviceDesc}>{s.desc}</p>
                </div>
                <div className={styles.serviceArrow} aria-hidden="true">→</div>
                <div className={styles.serviceHoverLine} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ══════ RAZONES — Manifiesto editorial ══════ */}
      <section className={styles.reasonsSection} aria-label="Por qué Metalduo">
        <div className="container">
          <div className={styles.reasonsLayout}>
            {/* Columna izquierda — título fijo */}
            <div className={styles.reasonsLeft}>
              <span className="label">Por qué nosotros</span>
              <h2 className={styles.reasonsTitle}>
                La diferencia<br />
                <em className="t-serif" style={{ textTransform: 'none', fontSize: '0.85em', color: 'var(--cream-dim)' }}>
                  está en los detalles.
                </em>
              </h2>
              <Link href="/nosotros" className="btn-outline" style={{ marginTop: '32px' }}>
                Conoce el taller
              </Link>
            </div>

            {/* Columna derecha — lista manifiesto */}
            <div
              ref={reasonsReveal.ref}
              className={`${styles.reasonsRight} ${reasonsReveal.visible ? styles.reasonsVisible : ''}`}
            >
              {reasons.map((r, i) => (
                <div
                  key={r.roman}
                  className={styles.reasonItem}
                  style={{ transitionDelay: `${i * 0.12}s` }}
                >
                  <span className={styles.reasonRoman} aria-hidden="true">{r.roman}</span>
                  <div className={styles.reasonContent}>
                    <h3 className={styles.reasonTitle}>{r.title}</h3>
                    <p className={styles.reasonDesc}>{r.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════ CTA COTIZADOR IA ══════ */}
      <section
        className={styles.ctaSection}
        ref={ctaReveal.ref}
        aria-label="Cotizador con Inteligencia Artificial"
      >
        <div className={styles.ctaTechGrid} aria-hidden="true" />
        <div className="container">
          <div className={`${styles.ctaInner} ${ctaReveal.visible ? styles.ctaVisible : ''}`}>
            {/* Terminal-style badge */}
            <div className={styles.ctaBadge}>
              <span className={styles.ctaDot} aria-hidden="true" />
              <span>IA · Gemini</span>
            </div>

            <h2 className={styles.ctaTitle}>
              Cotiza tu proyecto<br />
              <em className="t-serif" style={{ textTransform: 'none', color: 'var(--copper-light)' }}>
                en minutos.
              </em>
            </h2>

            <p className={styles.ctaDesc}>
              Describe tu proyecto o sube una imagen. Nuestra IA especializada en metalmecánica
              analiza materiales, procesos y te entrega una estimación detallada en pesos chilenos.
            </p>

            {/* Terminal preview */}
            <div className={styles.terminal}>
              <div className={styles.terminalBar}>
                <span /><span /><span />
                <span className={styles.terminalTitle}>cotizador-ia.tsx</span>
              </div>
              <div className={styles.terminalBody}>
                <p><span className={styles.tc1}>user</span> <span className={styles.tc2}>›</span> <span className={styles.tc3}>quiero una bandeja de acero inox 750×300mm</span></p>
                <p><span className={styles.tc1}>ia</span>   <span className={styles.tc2}>›</span> <span className={styles.tc4}>¿qué espesor de chapa necesitas?</span></p>
                <p><span className={styles.tc1}>user</span> <span className={styles.tc2}>›</span> <span className={styles.tc3}>2mm, con bordes doblados</span></p>
                <p><span className={styles.tc1}>ia</span>   <span className={styles.tc2}>›</span> <span className={styles.tc4}>Estimación: $45.000 – $62.000 CLP ✓</span></p>
              </div>
            </div>

            <Link href="/cotizar" className={`btn-primary ${styles.ctaBtn}`} id="section-cotizar-btn">
              <span>Iniciar cotización gratis</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* ══════ GALERÍA — Trabajos destacados ══════ */}
      <section className={styles.worksSection} aria-label="Trabajos realizados">
        <div className="container">
          <div className={styles.worksMeta}>
            <span className="label">Galería</span>
            <div className={styles.worksHeadRow}>
              <h2 className={styles.worksTitle}>Trabajos</h2>
              <Link href="/trabajos" className="btn-ghost">
                <span>Ver todos</span>
                <span className="arrow" aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Scroll horizontal */}
        <div
          ref={worksReveal.ref}
          className={`${styles.worksTrack} ${worksReveal.visible ? styles.worksVisible : ''}`}
        >
          {works.map((w, i) => (
            <div
              key={w.id}
              className={`${styles.workCard} ${w.wide ? styles.workCardWide : ''}`}
              style={{ transitionDelay: `${i * 0.1}s` }}
            >
              <div className={styles.workImgWrap}>
                <Image
                  src={w.img}
                  alt={w.title}
                  fill
                  sizes="(max-width: 768px) 80vw, 400px"
                  style={{ objectFit: 'cover' }}
                />
                <div className={styles.workOverlay}>
                  <span className={styles.workCat}>{w.cat}</span>
                  <h3 className={styles.workTitle}>{w.title}</h3>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ══════ MARQUEE — servicios en movimiento ══════ */}
      <section className={styles.marqueeSection} aria-hidden="true">
        <div className={styles.marqueeTrack}>
          <div className={styles.marqueeInner}>
            {['Corte Plasma', '·', 'Guillotina', '·', 'Plegadora', '·', 'Cilindrado', '·', 'Soldadura MIG', '·', 'Soldadura TIG', '·', 'Pintura Electrostática', '·',
              'Corte Plasma', '·', 'Guillotina', '·', 'Plegadora', '·', 'Cilindrado', '·', 'Soldadura MIG', '·', 'Soldadura TIG', '·', 'Pintura Electrostática', '·'].map((item, i) => (
              <span key={i} className={item === '·' ? styles.marqueeDot : styles.marqueeItem}>
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      <Footer />
      <WhatsAppButton />
    </>
  );
}

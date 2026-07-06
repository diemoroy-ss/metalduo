import Link from 'next/link';
import styles from './Footer.module.css';

const services = [
  { label: 'Corte Plasma', href: '/servicios#plasma' },
  { label: 'Guillotina', href: '/servicios#guillotina' },
  { label: 'Plegadora', href: '/servicios#plegadora' },
  { label: 'Pintura Electrostática', href: '/servicios#pintura' },
  { label: 'Soldadura MIG', href: '/servicios#mig' },
  { label: 'Soldadura TIG', href: '/servicios#tig' },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.technical} aria-hidden="true" />

      <div className={styles.main}>
        <div className={styles.container}>

          {/* Top — Logo y teléfono gigante */}
          <div className={styles.top}>
            <div className={styles.brand}>
              <div className={styles.logoMark}>
                <span className={styles.lmMain}>Metal</span>
                <span className={styles.lmAccent}>duo</span>
              </div>
              <p className={styles.tagline}>
                Metalmecánica industrial<br />en Quilicura, Santiago.
              </p>
            </div>

            {/* Número teléfono como elemento tipográfico */}
            <a href="tel:+56912345678" className={styles.phoneHero} aria-label="Llamar a Metalduo">
              <span className={styles.phonePre}>LLÁMANOS</span>
              <span className={styles.phoneNum}>+56 9 XXXX XXXX</span>
            </a>
          </div>

          <div className={styles.divider} />

          {/* Mid — Links, servicios, contacto */}
          <div className={styles.mid}>
            {/* Servicios */}
            <div className={styles.col}>
              <span className={styles.colTitle}>Servicios</span>
              <ul className={styles.linkList}>
                {services.map((s) => (
                  <li key={s.href}>
                    <Link href={s.href} className={styles.footerLink}>{s.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Empresa */}
            <div className={styles.col}>
              <span className={styles.colTitle}>Empresa</span>
              <ul className={styles.linkList}>
                <li><Link href="/nosotros" className={styles.footerLink}>Nosotros</Link></li>
                <li><Link href="/trabajos" className={styles.footerLink}>Trabajos</Link></li>
                <li><Link href="/cotizar" className={styles.footerLink}>Cotizador IA</Link></li>
                <li><Link href="/contacto" className={styles.footerLink}>Contacto</Link></li>
              </ul>
            </div>

            {/* Ubicación */}
            <div className={styles.col}>
              <span className={styles.colTitle}>Ubicación</span>
              <address className={styles.address}>
                <p>Quilicura, Santiago</p>
                <p>Región Metropolitana</p>
                <p>Chile</p>
              </address>
              <a href="mailto:contacto@metalduo.cl" className={styles.emailLink}>
                contacto@metalduo.cl
              </a>
            </div>

            {/* Texto vertical decorativo */}
            <div className={styles.verticalBlock} aria-hidden="true">
              <span className={styles.verticalText}>METALDUO</span>
            </div>
          </div>

          <div className={styles.divider} />

          {/* Bottom — Copyright */}
          <div className={styles.bottom}>
            <span className={styles.copy}>
              © {year} Metalduo SPA. Todos los derechos reservados.
            </span>
            <div className={styles.bottomLinks}>
              <span className={styles.legal}>RUT: 76.XXX.XXX-X</span>
              <a
                href="https://wa.me/56912345678?text=Hola,%20quisiera%20cotizar%20un%20proyecto."
                target="_blank"
                rel="noopener noreferrer"
                className={styles.waLink}
              >
                WhatsApp →
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Metalduo SPA — Taller Metalmecánico en Quilicura, Santiago',
    template: '%s | Metalduo SPA',
  },
  description:
    'Taller metalmecánico integral en Quilicura, Santiago. Corte plasma, cilindrado de planchas, guillotina, plegadora, pintura electrostática y soldadura. Cotiza con IA en minutos.',
  keywords: [
    'taller metalmecanico santiago',
    'corte plasma quilicura',
    'cilindrado de planchas santiago',
    'plegadora metal santiago',
    'guillotina metal',
    'pintura electrostatica santiago',
    'soldadura mig tig',
    'metalduo',
    'maestranza quilicura',
  ],
  authors: [{ name: 'Metalduo SPA' }],
  creator: 'Metalduo SPA',
  metadataBase: new URL('https://www.metalduo.cl'),
  openGraph: {
    type: 'website',
    locale: 'es_CL',
    url: 'https://www.metalduo.cl',
    siteName: 'Metalduo SPA',
    title: 'Metalduo SPA — Taller Metalmecánico en Quilicura',
    description:
      'Corte plasma, cilindrado de planchas, guillotina, plegadora, pintura electrostática y soldadura MIG/TIG. Cotiza tu proyecto con IA en minutos.',
    images: [{ url: '/images/hero_workshop.png', width: 1200, height: 630, alt: 'Metalduo SPA Taller' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Metalduo SPA — Taller Metalmecánico',
    description: 'Taller integral con corte plasma, cilindrado, soldadura, plegado y pintura electrostática en Quilicura.',
    images: ['/images/hero_workshop.png'],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-scroll-behavior="smooth">
      <head>
        <meta name="geo.region" content="CL-RM" />
        <meta name="geo.placename" content="Quilicura, Santiago, Chile" />
        <meta name="geo.position" content="-33.3611;-70.7303" />
        <meta name="ICBM" content="-33.3611, -70.7303" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Serif+Display:ital@0;1&family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "LocalBusiness",
              "name": "Metalduo SPA",
              "image": "https://www.metalduo.cl/images/hero_workshop.png",
              "@id": "https://www.metalduo.cl/#organization",
              "url": "https://www.metalduo.cl",
              "telephone": "+56912345678",
              "priceRange": "$$",
              "address": {
                "@type": "PostalAddress",
                "streetAddress": "Las Torres 1234",
                "addressLocality": "Quilicura",
                "addressRegion": "Región Metropolitana",
                "postalCode": "8700000",
                "addressCountry": "CL"
              },
              "geo": {
                "@type": "GeoCoordinates",
                "latitude": -33.3611,
                "longitude": -70.7303
              },
              "openingHoursSpecification": {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": [
                  "Monday",
                  "Tuesday",
                  "Wednesday",
                  "Thursday",
                  "Friday"
                ],
                "opens": "08:30",
                "closes": "18:00"
              },
              "hasOfferCatalog": {
                "@type": "OfferCatalog",
                "name": "Servicios Metalmecánicos",
                "itemListElement": [
                  {
                    "@type": "Offer",
                    "itemOffered": {
                      "@type": "Service",
                      "name": "Corte Plasma CNC",
                      "description": "Corte de metales de alta precisión en Quilicura."
                    }
                  },
                  {
                    "@type": "Offer",
                    "itemOffered": {
                      "@type": "Service",
                      "name": "Cilindrado de Planchas",
                      "description": "Curvado de tubos y calandrado de chapas metálicas."
                    }
                  },
                  {
                    "@type": "Offer",
                    "itemOffered": {
                      "@type": "Service",
                      "name": "Plegado Hidráulico",
                      "description": "Doblado de planchas con ángulos precisos."
                    }
                  },
                  {
                    "@type": "Offer",
                    "itemOffered": {
                      "@type": "Service",
                      "name": "Pintura Electrostática",
                      "description": "Pintura al horno de gran duración y resistencia."
                    }
                  }
                ]
              }
            })
          }}
        />
      </head>
      <body>
        {/* Grain texture overlay */}
        <div className="grain-overlay" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}

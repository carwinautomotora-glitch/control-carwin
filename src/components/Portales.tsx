
import {
  Globe, CarFront, ShoppingBag, Facebook, Instagram,
  Music2, Youtube, ExternalLink, Link2, Megaphone, Clock
} from 'lucide-react';

const portals = [
  {
    name: 'Chileautos',
    icon: CarFront,
    color: '#3984DB',
    status: 'Certificación pendiente',
    description: 'Administración de inventario, clientes y facturación.',
    links: [
      { label: 'Mi inventario', url: 'https://cp.chileautos.cl/inventory' },
      { label: 'CRM Clientes', url: 'https://cp.chileautos.cl/crm' },
      { label: 'Mis facturas', url: 'https://cp.chileautos.cl/invoices' },
      { label: 'Vitrina CARWIN', url: 'https://www.chileautos.cl/automotoras/carwin/' }
    ]
  },
  {
    name: 'Mercado Libre',
    icon: ShoppingBag,
    color: '#EAB308',
    status: 'Acceso directo habilitado',
    description: 'Administración de publicaciones y cuenta comercial.',
    links: [
      { label: 'Mis publicaciones', url: 'https://www.mercadolibre.cl/publicaciones/listado' },
      { label: 'Mi cuenta', url: 'https://www.mercadolibre.cl/accounts/profile#menu-user' }
    ]
  },
  {
    name: 'CARWIN WEB',
    icon: Globe,
    color: '#22C55E',
    status: 'Acceso directo habilitado',
    description: 'Administración de stock, fotografías, precios y banners.',
    links: [
      { label: 'Dashboard administrador', url: 'https://carwin.cl/admin' },
      { label: 'Ver página pública', url: 'https://carwin.cl/' }
    ]
  },
  {
    name: 'Facebook LEVA',
    icon: Facebook,
    color: '#438DFF',
    status: 'Gestión personal',
    description: 'Publicaciones comerciales desde la cuenta personal.',
    links: [
      { label: 'Mi Marketplace', url: 'https://www.facebook.com/marketplace/?ref=bookmark&locale=es_LA' }
    ]
  },
  {
    name: 'Facebook CARWIN',
    icon: Facebook,
    color: '#1877F2',
    status: 'Gestión comercial',
    description: 'Página oficial y presencia comercial de CARWIN.',
    links: [
      { label: 'Página CARWIN', url: 'https://www.facebook.com/profile.php?id=61593934513823' },
      { label: 'Meta Business Suite', url: 'https://business.facebook.com/' }
    ]
  },
  {
    name: 'Instagram',
    icon: Instagram,
    color: '#E1306C',
    status: 'Gestión comercial',
    description: 'Publicaciones, reels y contenido comercial de CARWIN.',
    links: [
      { label: '@carwin.cl', url: 'https://www.instagram.com/carwin.cl/' }
    ]
  },
  {
    name: 'TikTok',
    icon: Music2,
    color: '#22D3EE',
    status: 'Gestión comercial',
    description: 'Videos promocionales y contenido audiovisual.',
    links: [
      { label: '@carwin.automotora', url: 'https://www.tiktok.com/@carwin.automotora' },
      { label: 'TikTok Studio', url: 'https://www.tiktok.com/tiktokstudio' }
    ]
  },
  {
    name: 'YouTube',
    icon: Youtube,
    color: '#FF3030',
    status: 'Gestión comercial',
    description: 'Canal audiovisual, videos y estadísticas de CARWIN.',
    links: [
      { label: 'Canal CARWIN', url: 'https://www.youtube.com/@Carwin-l3n' },
      { label: 'YouTube Studio', url: 'https://studio.youtube.com/' }
    ]
  }
];

export default function Portales() {
  return (
    <section className="carwin-portales">
      <style>{`
        .carwin-portales {
          padding: 24px 0;
          color: #fff;
        }

        .cp-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .cp-card {
          background: #111827;
          border: 1px solid #263449;
          border-radius: 16px;
          padding: 22px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          min-width: 0;
        }

        .cp-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 12px 14px;
          border-radius: 9px;
          text-decoration: none;
          font-size: 13px;
          font-weight: 700;
          transition: filter .2s, transform .2s;
        }

        .cp-link:hover {
          filter: brightness(1.35);
          transform: translateY(-1px);
        }

        .cp-link:focus-visible {
          outline: 2px solid #D6AD54;
          outline-offset: 3px;
        }

        .cp-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 26px;
        }

        @media (max-width: 1050px) {
          .cp-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 700px) {
          .cp-grid, .cp-stats {
            grid-template-columns: 1fr;
          }

          .cp-card {
            padding: 18px;
          }
        }
      `}</style>

      <header style={{ marginBottom: 28 }}>
        <div style={{
          color: '#D6AD54',
          fontSize: 12,
          letterSpacing: 2,
          fontWeight: 700
        }}>
          CARWIN CONTROL · GERENCIA COMERCIAL
        </div>

        <h1 style={{
          fontSize: 30,
          fontWeight: 800,
          margin: '10px 0',
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}>
          <Megaphone color="#D6AD54" />
          CARWIN PORTALES
        </h1>

        <p style={{ color: '#94A3B8', fontSize: 14 }}>
          Centro de administración de canales comerciales.
        </p>
      </header>

      <div className="cp-stats">
        {[
          {
            label: 'Canales comerciales',
            value: portals.length,
            color: '#438DFF'
          },
          {
            label: 'Sitios propios en el directorio',
            value: portals.filter(portal => portal.name === 'CARWIN WEB').length,
            color: '#22C55E'
          },
          {
            label: 'Integraciones externas habilitadas aquí',
            value: 0,
            color: '#D6AD54'
          }
        ].map(item => (
          <div key={item.label} style={{
            background: '#111827',
            border: '1px solid #263449',
            borderRadius: 14,
            padding: 20
          }}>
            <div style={{ color: '#94A3B8', fontSize: 12 }}>
              {item.label}
            </div>

            <div style={{
              color: item.color,
              fontSize: 34,
              fontWeight: 800,
              marginTop: 8
            }}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      <div className="cp-grid">
        {portals.map(portal => {
          const Icon = portal.icon;

          return (
            <article
              key={portal.name}
              className="cp-card"
              style={{ borderTop: `3px solid ${portal.color}` }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14
              }}>
                <div style={{
                  background: `${portal.color}18`,
                  color: portal.color,
                  padding: 14,
                  borderRadius: 12,
                  flexShrink: 0
                }}>
                  <Icon size={28} />
                </div>

                <div>
                  <h2 style={{
                    fontSize: 18,
                    fontWeight: 700,
                    margin: 0
                  }}>
                    {portal.name}
                  </h2>

                  <span style={{
                    color: portal.color,
                    fontSize: 11,
                    fontWeight: 600
                  }}>
                    {portal.status}
                  </span>
                </div>
              </div>

              <p style={{
                color: '#94A3B8',
                fontSize: 13,
                lineHeight: 1.6,
                minHeight: 42
              }}>
                {portal.description}
              </p>

              <div style={{
                borderTop: '1px solid #263449',
                paddingTop: 14,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 10
              }}>
                <div>
                  <div style={{ color: '#94A3B8', fontSize: 11 }}>
                    Publicaciones
                  </div>
                  <strong style={{ fontSize: 22 }}>—</strong>
                </div>

                <div>
                  <div style={{ color: '#94A3B8', fontSize: 11 }}>
                    Leads
                  </div>
                  <strong style={{ fontSize: 22 }}>—</strong>
                </div>
              </div>

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 9,
                marginTop: 'auto'
              }}>
                {portal.links.map(link => (
                  <a
                    key={link.label}
                    className="cp-link"
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      background: `${portal.color}18`,
                      border: `1px solid ${portal.color}55`,
                      color: portal.color
                    }}
                  >
                    {link.label}
                    <ExternalLink size={15} />
                  </a>
                ))}
              </div>
            </article>
          );
        })}

        <article
          className="cp-card"
          style={{ borderTop: '3px solid #D6AD54' }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14
          }}>
            <div style={{
              background: '#D6AD5418',
              color: '#D6AD54',
              padding: 14,
              borderRadius: 12
            }}>
              <Link2 size={28} />
            </div>

            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                CARWIN CONNECT
              </h2>

              <span style={{ color: '#D6AD54', fontSize: 11 }}>
                Centro de integraciones
              </span>
            </div>
          </div>

          <p style={{
            color: '#94A3B8',
            fontSize: 13,
            lineHeight: 1.7
          }}>
            Plataforma destinada a coordinar las futuras
            integraciones comerciales de CARWIN.
          </p>

          <div style={{
            borderTop: '1px solid #263449',
            paddingTop: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 14
          }}>
            {[
              'Sincronización de inventario',
              'Actualización de precios',
              'Gestión de publicaciones',
              'Recepción automática de leads'
            ].map(item => (
              <div key={item} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 9,
                color: '#94A3B8',
                fontSize: 13
              }}>
                <Clock size={15} color="#D6AD54" />
                {item}
              </div>
            ))}
          </div>

          <div style={{
            marginTop: 'auto',
            padding: 12,
            background: '#D6AD5418',
            border: '1px solid #D6AD5444',
            borderRadius: 9,
            color: '#D6AD54',
            fontSize: 12,
            textAlign: 'center'
          }}>
            Integraciones pendientes de validación
          </div>
        </article>
      </div>

      <footer style={{
        marginTop: 24,
        color: '#94A3B8',
        fontSize: 12,
        textAlign: 'center',
        lineHeight: 1.7
      }}>
        CARWIN PORTALES 1.0 · Centro de Gestión Comercial
        <br />
        Los accesos externos requieren una sesión autorizada.
        Los indicadores se habilitarán al validar las integraciones.
      </footer>
    </section>
  );
}

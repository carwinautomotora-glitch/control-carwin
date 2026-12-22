
import {
  Globe, CarFront, ShoppingBag, Store, Instagram,
  Music2, ExternalLink, Link2, Megaphone, Clock
} from 'lucide-react';

const portals = [
  {
    name: 'Chileautos',
    icon: CarFront,
    color: '#3984DB',
    status: 'Certificación pendiente',
    description: 'Publicación de vehículos y recepción de oportunidades comerciales.',
    url: 'https://www.chileautos.cl',
    action: 'Abrir Chileautos'
  },
  {
    name: 'Mercado Libre',
    icon: ShoppingBag,
    color: '#EAB308',
    status: 'Conexión por verificar',
    description: 'Administración de publicaciones y consultas de compradores.',
    url: 'https://www.mercadolibre.cl',
    action: 'Abrir Mercado Libre'
  },
  {
    name: 'Facebook Marketplace',
    icon: Store,
    color: '#1877F2',
    status: 'Integración pendiente',
    description: 'Difusión de vehículos y oportunidades comerciales.',
    url: 'https://www.facebook.com/marketplace/',
    action: 'Abrir Marketplace'
  },
  {
    name: 'Instagram',
    icon: Instagram,
    color: '#E1306C',
    status: 'Gestión comercial',
    description: 'Contenido comercial, publicaciones y presencia de CARWIN.',
    url: 'https://www.instagram.com/carwin.cl/',
    action: 'Abrir Instagram'
  },
  {
    name: 'TikTok',
    icon: Music2,
    color: '#22D3EE',
    status: 'Gestión comercial',
    description: 'Videos promocionales y contenido audiovisual.',
    url: 'https://www.tiktok.com/',
    action: 'Abrir TikTok'
  },
  {
    name: 'CARWIN WEB',
    icon: Globe,
    color: '#22C55E',
    status: 'Sitio operativo',
    description: 'Administración de stock, fotografías, precios y banners.',
    url: 'https://carwin.cl/admin',
    action: 'Abrir administrador'
  }
];

export default function Portales() {
  return (
    <section style={{ padding: '24px 0', color: '#fff' }}>
      <div style={{ marginBottom: 28 }}>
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
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
        gap: 14,
        marginBottom: 26
      }}>
        {[
          { label: 'Canales comerciales', value: '6', color: '#438DFF' },
          { label: 'Sitio propio operativo', value: '1', color: '#22C55E' },
          { label: 'Integraciones externas verificadas', value: '0', color: '#D6AD54' }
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

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
        gap: 18
      }}>
        {portals.map(portal => {
          const Icon = portal.icon;

          return (
            <article key={portal.name} style={{
              background: '#111827',
              border: '1px solid #263449',
              borderTop: `3px solid ${portal.color}`,
              borderRadius: 16,
              padding: 22,
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14
              }}>
                <div style={{
                  background: `${portal.color}18`,
                  color: portal.color,
                  padding: 14,
                  borderRadius: 12
                }}>
                  <Icon size={28} />
                </div>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 700 }}>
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

              <a
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  marginTop: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  background: `${portal.color}18`,
                  border: `1px solid ${portal.color}55`,
                  color: portal.color,
                  borderRadius: 10,
                  padding: 12,
                  textDecoration: 'none',
                  fontSize: 13,
                  fontWeight: 700
                }}
              >
                {portal.action}
                <ExternalLink size={15} />
              </a>
            </article>
          );
        })}
      </div>

      <div style={{
        marginTop: 26,
        padding: 20,
        background: '#111827',
        border: '1px solid #263449',
        borderRadius: 14
      }}>
        <h3 style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          color: '#D6AD54',
          fontWeight: 700
        }}>
          <Link2 size={20} />
          CARWIN CONNECT
        </h3>
        <p style={{
          color: '#94A3B8',
          fontSize: 13,
          lineHeight: 1.7,
          marginTop: 10
        }}>
          Las futuras integraciones de stock, precios,
          publicaciones y oportunidades comerciales serán
          coordinadas mediante CARWIN CONNECT.
        </p>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          color: '#D6AD54',
          fontSize: 12,
          marginTop: 14
        }}>
          <Clock size={15} />
          Integraciones externas pendientes de validación.
        </div>
      </div>
    </section>
  );
}
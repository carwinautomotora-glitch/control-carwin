import {
  CarFront, Handshake, Wallet, Calculator,
  ClipboardCheck, Users, LayoutDashboard,
  Globe, Megaphone, Bot, FileText, BarChart3, Link2
} from 'lucide-react';

type Props = {
  onNavigate: (section: string) => void;
};

const modules = [
  { name: 'Stock', icon: CarFront, color: '#0055FF', id: 'inventory' },
  { name: 'Ventas', icon: Handshake, color: '#00C853', id: 'sales' },
  { name: 'Finanzas', icon: Wallet, color: '#00C853', id: 'finance' },
  { name: 'Tasador VIP', icon: Calculator, color: '#A855F7', id: 'tasador' },
  { name: 'Peritaje', icon: ClipboardCheck, color: '#FF008C', id: 'peritaje' },
  { name: 'CRM', icon: Users, color: '#FF6500', id: 'crm' },
  { name: 'Dashboard', icon: LayoutDashboard, color: '#438DFF', id: 'dashboard' },
  { name: 'CARWIN.CL', icon: Globe, color: '#438DFF', id: 'web' },
  { name: 'CARWIN CONNECT', icon: Link2, color: '#00E5FF', id: 'connect' },
  { name: 'Portales', icon: Megaphone, color: '#FF6500', id: 'portales' },
  { name: 'Denyse IA', icon: Bot, color: '#FF008C', id: 'denyse' },
  { name: 'Documentos', icon: FileText, color: '#B4BCC8', id: 'documentos' },
  { name: 'Reportes', icon: BarChart3, color: '#D6AD54', id: 'reports' },
];

export default function CentroOperaciones({ onNavigate }: Props) {
  return (
    <section style={{ margin: '24px 0' }}>
      <div style={{ marginBottom: 18 }}>
        <h2 style={{ color: '#FFFFFF', fontSize: 23, fontWeight: 700 }}>
          CENTRO DE OPERACIONES
        </h2>
        <p style={{ color: '#D6AD54', fontSize: 13 }}>
          CARWIN CONTROL 3.0 · GERENCIA COMERCIAL
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: 12
      }}>
        {modules.map(({ name, icon: Icon, color, id }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
  if (id === 'tasador') {
    window.open('https://carwin-tasador-vip-2.vercel.app/', '_blank', 'noopener,noreferrer');
  } else if (id === 'peritaje') {
    window.open('https://carwin-peritaje-express.ai.studio', '_blank', 'noopener,noreferrer');
  } else if (id === 'web') {
    window.open('https://carwin.cl', '_blank', 'noopener,noreferrer');
  } else if (id === 'connect') {
    onNavigate(id);
  } else {
    onNavigate(id);
  }
}}
            style={{
              background: '#141E2E',
              border: `1px solid ${color}`,
              borderRadius: 14,
              minHeight: 110,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              cursor: 'pointer',
              color: '#FFFFFF',
              fontSize: 16,
              fontWeight: 700
            }}
          >
            <Icon size={30} color={color} />
            {name}
          </button>
        ))}
      </div>
    </section>
  );
}
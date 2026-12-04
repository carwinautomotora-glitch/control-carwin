import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { money } from '@/lib/format';
import { CarFront, RefreshCw, CheckCircle2, XCircle, AlertTriangle, Globe } from 'lucide-react';

interface WebVehicle {
  web_id: string;
  patente: string;
  marca: string;
  modelo: string;
  version: string;
  anio: number;
  km: number;
  precio: number;
  estado: string;
}

interface ControlRow {
  plate: string;
  model: string;
  price: number;
  status: string;
}

interface MatchRow {
  plate: string;
  label: string;
  controlPrice: number | null;
  webPrice: number | null;
  diff: number | null;
  match: 'ok' | 'price' | 'only_control' | 'only_web';
  controlStatus?: string;
  webStatus?: string;
}

type Props = { vehicles: { id: string; plate: string; model: string; sale_price: number; status: 'active' | 'sold' | 'removed' }[]; sales: { vehicle_id: string; real_sale_price: number; status: 'completed' | 'cancelled' }[] };

const normalizePlate = (value: string) => value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

export default function CarwinConnect({ vehicles, sales }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [webVehicles, setWebVehicles] = useState<WebVehicle[] | null>(null);
  const [lastQuery, setLastQuery] = useState<string | null>(null);

  const controlRows: ControlRow[] = useMemo(() => vehicles.map((v) => {
    const completedSale = sales.find((s) => s.vehicle_id === v.id && s.status === 'completed');
    return {
      plate: normalizePlate(v.plate),
      model: v.model,
      price: v.status === 'sold' && completedSale ? completedSale.real_sale_price : v.sale_price,
      status: v.status,
    };
  }), [vehicles, sales]);

  const report = useMemo(() => {
    if (!webVehicles) return null;
    const webByPlate = new Map<string, WebVehicle>();
    for (const w of webVehicles) {
      const key = normalizePlate(w.patente);
      webByPlate.set(key, w);
    }
    const rows: MatchRow[] = [];
    const seenControl = new Set<string>();
    for (const c of controlRows) {
      if (!c.plate) continue;
      if (seenControl.has(c.plate)) continue;
      seenControl.add(c.plate);
      const web = webByPlate.get(c.plate);
      if (web) {
        const diff = c.price && web.precio ? c.price - web.precio : null;
        rows.push({ plate: c.plate, label: c.model, controlPrice: c.price || null, webPrice: web.precio || null, diff, match: diff !== null && diff !== 0 ? 'price' : 'ok', controlStatus: c.status, webStatus: web.estado });
      } else if (c.status === 'active') {
        rows.push({ plate: c.plate, label: c.model, controlPrice: c.price || null, webPrice: null, diff: null, match: 'only_control', controlStatus: c.status });
      }
    }
    for (const [plate, web] of webByPlate) {
      if (!seenControl.has(plate)) {
        rows.push({ plate, label: `${web.marca} ${web.modelo} ${web.version}`.trim(), controlPrice: null, webPrice: web.precio || null, diff: null, match: 'only_web', webStatus: web.estado });
      }
    }
    const sortRank = { price: 0, only_web: 1, only_control: 2, ok: 3 } as const;
    rows.sort((a, b) => sortRank[a.match] - sortRank[b.match] || a.plate.localeCompare(b.plate));
    return {
      rows,
      controlCount: controlRows.filter((c) => c.plate).length,
      webCount: webVehicles.length,
      matched: rows.filter((r) => r.match === 'ok' || r.match === 'price').length,
      priceDiffs: rows.filter((r) => r.match === 'price'),
      pendingPublish: rows.filter((r) => r.match === 'only_control' && r.controlStatus === 'active').length,
      soldPublished: rows.filter((r) => r.match !== 'only_web' && r.controlStatus === 'sold' && r.webStatus),
      onlyWeb: rows.filter((r) => r.match === 'only_web'),
    };
  }, [webVehicles, controlRows]);

  const query = async () => {
    setLoading(true); setError(''); setPending(false);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const jwt = sessionData.session?.access_token;
      if (!jwt) throw new Error('Sesión no disponible. Vuelve a iniciar sesión.');
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/carwin-connect`, {
        headers: { Authorization: `Bearer ${jwt}` },
      });
      const body = await response.json().catch(() => null);
      if (response.status === 503 && body?.error === 'pending_secret') { setPending(true); setWebVehicles(null); return; }
      if (!response.ok) throw new Error(body?.error ?? `Consulta falló (${response.status})`);
      if (!body?.ok || !Array.isArray(body.vehiculos)) throw new Error('Respuesta inesperada del servidor.');
      setWebVehicles(body.vehiculos as WebVehicle[]);
      setLastQuery(new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date()));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo consultar el inventario WEB.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void query(); }, []);

  const stats = report ? [
    { label: 'CONTROL', value: String(report.controlCount), color: '#65bfff' },
    { label: 'WEB', value: String(report.webCount), color: '#53efb2' },
    { label: 'Coincidentes', value: String(report.matched), color: '#ffd45e' },
    { label: 'Dif. precio', value: String(report.priceDiffs.length), color: report.priceDiffs.length ? '#ff8795' : '#53efb2' },
    { label: 'Sin publicar', value: String(report.pendingPublish), color: '#ffb000' },
    { label: 'Vendidos publicados', value: String(report.soldPublished.length), color: '#ff8795' },
    { label: 'Solo en WEB', value: String(report.onlyWeb.length), color: '#c5aaff' },
  ] : [];

  return (
    <section className="page-heading" style={{ display: 'block' }}>
      <div style={{ background: 'linear-gradient(145deg,#0c2a4d,#081d3a)', border: '1px solid #2a9df4', borderRadius: 16, padding: 20, marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <p style={{ color: '#65d8ff', fontSize: 11, letterSpacing: 1.5, fontWeight: 700, margin: 0 }}>CARWIN CONNECT 1.0 · SOLO LECTURA</p>
            <h2 style={{ color: '#fff', margin: '4px 0 2px', fontSize: 22 }}>Conexión CONTROL ↔ CARWIN.CL</h2>
            <p style={{ color: '#9fb6cf', fontSize: 13, margin: 0 }}>
              {lastQuery ? `Última consulta: ${lastQuery}` : 'Compara inventarios por patente normalizada.'}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: pending ? '#4c3508' : error ? '#4a1523' : '#0a3d2e', color: pending ? '#ffcc43' : error ? '#ff8795' : '#35ecc1', padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
              {pending ? <AlertTriangle size={14} /> : error ? <XCircle size={14} /> : webVehicles ? <CheckCircle2 size={14} /> : <Globe size={14} />}
              {pending ? 'PENDIENTE DE CONFIGURAR' : error ? 'SIN CONEXIÓN' : webVehicles ? 'CONECTADO' : 'CONSULTANDO...'}
            </span>
            <button onClick={() => void query()} disabled={loading} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#0055FF', border: 0, color: '#fff', fontWeight: 700, padding: '10px 16px', borderRadius: 10, cursor: loading ? 'wait' : 'pointer' }}>
              <RefreshCw size={16} className={loading ? 'cw-spin' : undefined} /> Consultar inventario
            </button>
          </div>
        </div>

        {pending && <p style={{ color: '#ffcc43', fontSize: 13, marginTop: 12 }}>Falta configurar el secreto del servidor CARWIN_CONNECT_TOKEN. La integración queda pendiente hasta que se configure.</p>}
        {error && !pending && <p style={{ color: '#ff8795', fontSize: 13, marginTop: 12 }}>{error}</p>}

        {report && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))', gap: 10, marginTop: 16 }}>
              {stats.map((s) => (
                <div key={s.label} style={{ background: '#0a2138', border: `1px solid ${s.color}55`, borderRadius: 12, padding: '10px 12px' }}>
                  <small style={{ color: '#9fb6cf', fontSize: 11 }}>{s.label}</small>
                  <strong style={{ display: 'block', color: s.color, fontSize: 24 }}>{s.value}</strong>
                </div>
              ))}
            </div>

            <div style={{ overflowX: 'auto', marginTop: 16 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
                <thead>
                  <tr style={{ color: '#65d8ff', fontSize: 12, textAlign: 'left' }}>
                    <th style={{ padding: '8px 10px' }}>Patente</th>
                    <th style={{ padding: '8px 10px' }}>Vehículo</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>Precio CONTROL</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>Precio WEB</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>Diferencia</th>
                    <th style={{ padding: '8px 10px' }}>Coincidencia</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((r) => (
                    <tr key={r.plate} style={{ borderTop: '1px solid #1d3a5c', color: '#e8f0fa', fontSize: 14 }}>
                      <td style={{ padding: '9px 10px', fontWeight: 700 }}>{r.plate}</td>
                      <td style={{ padding: '9px 10px' }}>{r.label}</td>
                      <td style={{ padding: '9px 10px', textAlign: 'right' }}>{r.controlPrice === null ? '—' : money(r.controlPrice)}</td>
                      <td style={{ padding: '9px 10px', textAlign: 'right' }}>{r.webPrice === null ? '—' : money(r.webPrice)}</td>
                      <td style={{ padding: '9px 10px', textAlign: 'right', color: r.diff === null ? '#9fb6cf' : r.diff === 0 ? '#53efb2' : '#ff8795', fontWeight: 700 }}>
                        {r.diff === null ? '—' : `${r.diff > 0 ? '+' : ''}${money(r.diff)}`}
                      </td>
                      <td style={{ padding: '9px 10px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: r.match === 'ok' ? '#53efb2' : r.match === 'price' ? '#ffd45e' : '#ff8795' }}>
                          {r.match === 'ok' ? <><CheckCircle2 size={14} /> Coincide</> : r.match === 'price' ? <><AlertTriangle size={14} /> Precio distinto</> : r.match === 'only_control' ? <><CarFront size={14} /> Pendiente publicar</> : <><Globe size={14} /> Solo WEB</>}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ color: '#9fb6cf', fontSize: 12, marginTop: 10 }}>Los precios de WEB son la referencia comercial. Ningún precio se actualiza automáticamente.</p>
          </>
        )}
      </div>
    </section>
  );
}

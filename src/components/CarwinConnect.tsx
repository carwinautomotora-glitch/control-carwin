import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { money } from '@/lib/format';
import {
  CarFront, RefreshCw, CheckCircle2, XCircle, AlertTriangle, Globe,
  Search, ArrowUpDown, Copy, ExternalLink, UploadCloud
} from 'lucide-react';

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
  vehicleId: string;
  plate: string;
  model: string;
  price: number;
  status: string;
}

type MatchKind = 'ok' | 'price' | 'only_control' | 'only_web' | 'invalid';

interface MatchRow {
  key?: string;
  vehicleId?: string;
  plate: string;
  marca: string;
  modelo: string;
  anio: number | null;
  controlPrice: number | null;
  webPrice: number | null;
  diff: number | null;
  diffPct: number | null;
  match: MatchKind;
  duplicated: boolean;
  controlStatus?: string;
  webStatus?: string;
}

type FilterKey = 'all' | 'ok' | 'price' | 'only_control' | 'sold_published' | 'only_web' | 'problems';
type SortKey = 'marca' | 'modelo' | 'anio' | 'controlPrice' | 'webPrice' | 'diff' | 'match';

type Props = {
  vehicles: { id: string; plate: string; model: string; sale_price: number; status: 'active' | 'reserved' | 'sold' | 'removed' }[];
  sales: { vehicle_id: string; real_sale_price: number; status: 'completed' | 'cancelled' }[];
  onRefresh: () => Promise<void>;
};

const normalizePlate = (value: string) => (value ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

const pct = (value: number) => `${(Math.round(value * 10) / 10).toLocaleString('es-CL')}%`;
const signMoney = (value: number) => `${value < 0 ? '-' : value > 0 ? '+' : ''}${money(Math.abs(value))}`;

const matchLabel = (r: MatchRow) => {
  if (!r.plate) return 'Sin patente';
  if (r.duplicated) return 'Patente duplicada';
  if (r.match === 'invalid') return 'Precio no válido';
  if (r.controlStatus === 'reserved') return 'Reservado · revisar publicación';
  if (r.controlStatus === 'sold') return 'Vendido publicado';
  if (r.controlStatus === 'removed') return 'Retirado publicado';
  if (r.match === 'ok') return 'Coincide';
  if (r.match === 'price') return 'Precio distinto';
  if (r.match === 'only_control') return 'Pendiente publicar';
  return 'Solo WEB';
};
const matchColor = (r: MatchRow) => (r.duplicated || r.match === 'only_web' ? '#c5aaff' : r.match === 'ok' ? '#53efb2' : r.match === 'price' ? '#ffd45e' : '#ffb000');

export default function CarwinConnect({ vehicles, sales, onRefresh }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [webVehicles, setWebVehicles] = useState<WebVehicle[] | null>(null);
  const [lastQuery, setLastQuery] = useState<string | null>(null);
  const [query0, setQuery0] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sortKey, setSortKey] = useState<SortKey>('marca');
  const [sortAsc, setSortAsc] = useState(true);
  const [direction, setDirection] = useState<'web' | 'control'>('web');
  const [showSimulation, setShowSimulation] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ updated: number; failed: number; detail: string[] } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const controlRows: ControlRow[] = useMemo(() => vehicles.map((v) => {
    const completedSale = sales.find((s) => s.vehicle_id === v.id && s.status === 'completed');
    return {
      vehicleId: v.id,
      plate: normalizePlate(v.plate),
      model: v.model,
      price: v.status === 'sold' && completedSale ? completedSale.real_sale_price : v.sale_price,
      status: v.status,
    };
  }), [vehicles, sales]);

  const report = useMemo(() => {
    const webList = webVehicles ?? [];
    const webCounts = new Map<string, number>();
    for (const w of webList) {
      const key = normalizePlate(w.patente);
      if (key) webCounts.set(key, (webCounts.get(key) ?? 0) + 1);
    }
    const controlCounts = new Map<string, number>();
    for (const c of controlRows) {
      if (c.plate) controlCounts.set(c.plate, (controlCounts.get(c.plate) ?? 0) + 1);
    }
    const isDuplicated = (plate: string) => (webCounts.get(plate) ?? 0) > 1 || (controlCounts.get(plate) ?? 0) > 1;

    const rows: MatchRow[] = [];
    const seenControl = new Set<string>();
    for (const c of controlRows) {
      if (!c.plate || seenControl.has(c.plate)) continue;
      seenControl.add(c.plate);
      const web = webList.find((w) => normalizePlate(w.patente) === c.plate);
      if (web) {
        const diff = Number.isFinite(c.price) && c.price > 0 && Number.isFinite(web.precio) && web.precio > 0 ? c.price - web.precio : null;
        const diffPct = diff !== null && web.precio ? (diff / web.precio) * 100 : null;
        const [marca, ...restModelo] = c.model.split(' ');
        rows.push({
          vehicleId: c.vehicleId,
          plate: c.plate, marca, modelo: restModelo.join(' ') || c.model, anio: web.anio ?? null,
          controlPrice: c.price || null, webPrice: web.precio || null, diff, diffPct,
          match: diff === null ? 'invalid' : diff !== 0 ? 'price' : 'ok', duplicated: isDuplicated(c.plate),
          controlStatus: c.status, webStatus: web.estado,
        });
      } else if (c.status === 'active') {
        const [marca, ...restModelo] = c.model.split(' ');
        rows.push({ plate: c.plate, marca, modelo: restModelo.join(' ') || c.model, anio: null, controlPrice: c.price || null, webPrice: null, diff: null, diffPct: null, match: 'only_control', duplicated: isDuplicated(c.plate), controlStatus: c.status });
      }
    }
    for (const w of webList) {
      const plate = normalizePlate(w.patente);
      if (!plate || seenControl.has(plate)) continue;
      rows.push({ plate, marca: w.marca, modelo: `${w.modelo} ${w.version}`.trim(), anio: w.anio ?? null, controlPrice: null, webPrice: w.precio || null, diff: null, diffPct: null, match: 'only_web', duplicated: isDuplicated(plate), webStatus: w.estado });
    }

    controlRows.forEach((c, i) => { if (!c.plate) rows.push({key: `missing-c-${i}`, plate: '', marca: '', modelo: c.model, anio: null, controlPrice: c.price, webPrice: null, diff: null, diffPct: null, match: 'invalid', duplicated: false, controlStatus: c.status}); });
    webList.forEach((w, i) => { if (!normalizePlate(w.patente)) rows.push({key: `missing-w-${i}`, plate: '', marca: w.marca, modelo: w.modelo, anio: w.anio, controlPrice: null, webPrice: w.precio, diff: null, diffPct: null, match: 'invalid', duplicated: false}); });
    const matchedRows = rows.filter((r) => r.plate && !r.duplicated && r.controlStatus === 'active' && webCounts.has(r.plate));
    const validPrices = matchedRows.filter(r => r.diff !== null);
    const stats = {
      controlTotal: vehicles.length,
      controlActive: controlRows.filter((c) => c.status === 'active').length,
      webCount: webList.length,
      matched: matchedRows.length,
      priceOk: matchedRows.filter((r) => r.match === 'ok').length,
      priceDiffs: matchedRows.filter((r) => r.match === 'price').length,
      pendingPublish: rows.filter((r) => r.match === 'only_control' && r.controlStatus === 'active').length,
      soldPublished: rows.filter((r) => r.match !== 'only_web' && r.controlStatus === 'sold' && r.webStatus).length,
      onlyWeb: rows.filter((r) => r.match === 'only_web').length,
      duplicated: rows.filter((r) => r.duplicated || !r.plate).length,
      inventoryPct: Math.max(webList.length, controlRows.filter(c => c.status === 'active').length) ? (matchedRows.length / Math.max(webList.length, controlRows.filter(c => c.status === 'active').length)) * 100 : 0,
      pricePct: validPrices.length ? (matchedRows.filter((r) => r.match === 'ok').length / validPrices.length) * 100 : 0,
    };
    return { rows, stats };
  }, [webVehicles, controlRows, vehicles]);

  const visibleRows = useMemo(() => {
    if (!report) return [];
    const term = query0.trim().toLowerCase();
    let rows = report.rows;
    if (term) rows = rows.filter((r) => `${r.plate} ${r.marca} ${r.modelo}`.toLowerCase().includes(term));
    if (filter === 'ok' || filter === 'price' || filter === 'only_control' || filter === 'only_web') rows = rows.filter((r) => r.match === filter);
    else if (filter === 'sold_published') rows = rows.filter((r) => r.controlStatus === 'sold' && r.webStatus);
    else if (filter === 'problems') rows = rows.filter((r) => r.duplicated || !r.plate);
    const dir = sortAsc ? 1 : -1;
    const val = (r: MatchRow): string | number => {
      switch (sortKey) {
        case 'marca': return r.marca.toLowerCase();
        case 'modelo': return r.modelo.toLowerCase();
        case 'anio': return r.anio ?? 0;
        case 'controlPrice': return r.controlPrice ?? -1;
        case 'webPrice': return r.webPrice ?? -1;
        case 'diff': return r.diff ?? Number.NaN;
        case 'match': return r.match;
      }
    };
    return [...rows].sort((a, b) => {
      const va = val(a), vb = val(b);
      if (typeof va === 'number' && typeof vb === 'number') {
        if (Number.isNaN(va)) return 1;
        if (Number.isNaN(vb)) return -1;
        return (va - vb) * dir;
      }
      return String(va).localeCompare(String(vb)) * dir;
    });
  }, [report, query0, filter, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else { setSortKey(key); setSortAsc(true); }
  };

  const query = async () => {
    if (loading) return;
    setShowSimulation(false);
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
      setSelected(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo consultar el inventario WEB.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void query(); }, []);

  const s = webVehicles ? report.stats : undefined;
  const stats = s ? [
    { label: 'Histórico CONTROL', value: String(s.controlTotal), color: '#65bfff' },
    { label: 'Stock activo CONTROL', value: String(s.controlActive), color: '#00E5FF' },
    { label: 'Publicado WEB', value: String(s.webCount), color: '#53efb2' },
    { label: 'Coincidentes', value: String(s.matched), color: '#ffd45e' },
    { label: 'Precios OK', value: String(s.priceOk), color: '#53efb2' },
    { label: 'Dif. precio', value: String(s.priceDiffs), color: s.priceDiffs ? '#ff8795' : '#53efb2' },
    { label: 'Sin publicar', value: String(s.pendingPublish), color: '#ffb000' },
    { label: 'Vendidos publicados', value: String(s.soldPublished), color: '#ff8795' },
    { label: 'Solo en WEB', value: String(s.onlyWeb), color: '#c5aaff' },
    { label: 'Duplicadas/faltantes', value: String(s.duplicated), color: '#ff8795' },
    { label: 'Coincidencia inventario', value: pct(s.inventoryPct), color: '#D6AD54' },
    { label: 'Coincidencia precios', value: pct(s.pricePct), color: '#D6AD54' },
  ] : [];

  const filters: { key: FilterKey; label: string }[] = [
    { key: 'all', label: 'Todos' },
    { key: 'ok', label: 'Coincidentes' },
    { key: 'price', label: 'Dif. precios' },
    { key: 'only_control', label: 'Pendientes publicar' },
    { key: 'sold_published', label: 'Vendidos publicados' },
    { key: 'only_web', label: 'Solo en WEB' },
    { key: 'problems', label: 'Duplicadas o faltantes' },
  ];

  const eligible = (r: MatchRow) => !!r.plate && !r.duplicated && r.controlStatus === 'active' && r.match === 'price' && r.diff !== null;
  const candidates = report.rows.filter(r => eligible(r) && selected.has(r.plate));

  type HistoryEntry = { id: string; synced_at: string; user_email: string; patente: string; modelo: string; direccion: 'web_to_control' | 'control_to_web'; precio_anterior: number; precio_nuevo: number; resultado: 'exitoso' | 'fallido' | 'parcial'; detalle: string };
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'exitoso' | 'fallido' | 'parcial'>('all');
  const [historyQuery, setHistoryQuery] = useState('');
  const loadHistory = async () => {
    const { data } = await supabase.from('carwin_sync_history').select('*').order('synced_at', { ascending: false }).limit(200);
    if (Array.isArray(data)) setHistory(data as HistoryEntry[]);
  };
  useEffect(() => { void loadHistory(); }, []);

  const logHistory = async (entry: Omit<HistoryEntry, 'id' | 'synced_at' | 'user_email'>) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const email = sessionData.session?.user?.email ?? '';
    const result = await supabase.from('carwin_sync_history').insert({ ...entry, user_email: email });
    if (result.error) setError(`No se pudo registrar en el historial: ${result.error.message}`);
    else void loadHistory();
  };

  const syncPrices = async () => {
    if (syncing) return;
    const targets = report.rows.filter((r) => eligible(r) && selected.has(r.plate) && r.webPrice !== null);
    if (!targets.length) { setError('Selecciona al menos un vehículo con diferencia de precio válida.'); return; }
    const toControl = direction === 'web';
    const lines = targets.map((r) => `${r.plate}: ${money((toControl ? r.controlPrice : r.webPrice) ?? 0)} → ${money((toControl ? r.webPrice : r.controlPrice) ?? 0)}`).join('\n');
    if (!window.confirm(`SINCRONIZAR PRECIOS ${toControl ? 'WEB → CONTROL' : 'CONTROL → WEB'}\n\n${lines}\n\nSe actualizarán ${targets.length} precio(s). Esta acción no se puede deshacer.`)) return;
    setSyncing(true); setError(''); setSyncResult(null);
    const detail: string[] = [];
    let updated = 0, failed = 0;
    if (toControl) {
      for (const r of targets) {
        const target = vehicles.find((v) => v.id === r.vehicleId);
        const web = webVehicles?.find((w) => normalizePlate(w.patente) === r.plate);
        const webPrice = Number(web?.precio);
        const currentPrice = Number(target?.sale_price);
        const okRow = !!target && !!web && target.status === 'active' && normalizePlate(target.plate) === r.plate
          && Number.isFinite(webPrice) && webPrice > 0 && Number.isFinite(currentPrice) && currentPrice !== webPrice;
        if (!okRow) { failed += 1; detail.push(`${r.plate}: validación previa falló (precio WEB ${web && webPrice > 0 ? 'válido' : 'no válido'}, CONTROL ${money(currentPrice)}). No se actualizó nada.`); continue; }
        const result = await supabase.from('carwin_vehicles')
          .update({ sale_price: webPrice })
          .eq('id', target.id)
          .eq('status', 'active')
          .select('id, sale_price');
        if (result.error) { failed += 1; detail.push(`${r.plate}: error de Supabase: ${result.error.message}`); void logHistory({ patente: r.plate, modelo: r.modelo, direccion: 'web_to_control', precio_anterior: currentPrice, precio_nuevo: webPrice, resultado: 'fallido', detalle: result.error.message }); continue; }
        const affected = Array.isArray(result.data) ? result.data.length : 0;
        if (affected === 0) { failed += 1; detail.push(`${r.plate}: la actualización afectó 0 registros (permisos o estado cambió). No se guardó el precio.`); void logHistory({ patente: r.plate, modelo: r.modelo, direccion: 'web_to_control', precio_anterior: currentPrice, precio_nuevo: webPrice, resultado: 'fallido', detalle: '0 registros afectados' }); continue; }
        const verify = await supabase.from('carwin_vehicles').select('sale_price').eq('id', target.id).maybeSingle();
        const saved = Number(verify.data?.sale_price);
        if (verify.error || saved !== webPrice) { failed += 1; detail.push(`${r.plate}: se intentó actualizar pero la verificación posterior muestra ${Number.isFinite(saved) ? money(saved) : 'valor no válido'}.`); void logHistory({ patente: r.plate, modelo: r.modelo, direccion: 'web_to_control', precio_anterior: currentPrice, precio_nuevo: webPrice, resultado: 'fallido', detalle: `verificación posterior: ${Number.isFinite(saved) ? money(saved) : 'no válido'}` }); continue; }
        updated += 1;
        detail.push(`${r.plate}: ${money(currentPrice)} → ${money(webPrice)} (verificado en CONTROL).`);
        void logHistory({ patente: r.plate, modelo: r.modelo, direccion: 'web_to_control', precio_anterior: currentPrice, precio_nuevo: webPrice, resultado: 'exitoso', detalle: 'Verificado en CONTROL' });
      }
    } else {
      const precios = targets.map((r) => ({ patente: r.plate, precio_anterior: Number(r.webPrice), precio: Number(r.controlPrice) }));
      if (precios.some((p) => !Number.isFinite(p.precio) || p.precio <= 0)) {
        setError('Hay precios de CONTROL no válidos en la selección. Corrige y reintenta.');
        setSyncing(false);
        return;
      }
      const { data: sessionData } = await supabase.auth.getSession();
      const jwt = sessionData.session?.access_token;
      if (!jwt) { setError('Sesión no disponible. Vuelve a iniciar sesión.'); setSyncing(false); return; }
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/carwin-connect/write-price`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ precios }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setError(body?.error ?? `La escritura hacia CARWIN.CL falló (${response.status}).`);
        for (const r of targets) void logHistory({ patente: r.plate, modelo: r.modelo, direccion: 'control_to_web', precio_anterior: Number(r.webPrice), precio_nuevo: Number(r.controlPrice), resultado: 'fallido', detalle: body?.error ?? `HTTP ${response.status}` });
        setSyncing(false);
        return;
      }
      const results: { patente?: string; ok?: boolean; mensaje?: string }[] = Array.isArray(body?.resultados) ? body.resultados : [];
      for (const r of targets) {
        const per = results.find((x) => (x.patente ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '') === r.plate);
        if (per && per.ok === false) { failed += 1; detail.push(`${r.plate}: ${per.mensaje ?? 'rechazado por CARWIN.CL.'}`); void logHistory({ patente: r.plate, modelo: r.modelo, direccion: 'control_to_web', precio_anterior: Number(r.webPrice), precio_nuevo: Number(r.controlPrice), resultado: 'fallido', detalle: per.mensaje ?? 'rechazado por CARWIN.CL' }); }
        else if (per && per.ok === true) { updated += 1; detail.push(`${r.plate}: ${money(r.webPrice ?? 0)} → ${money(r.controlPrice ?? 0)} (aplicado en WEB).`); void logHistory({ patente: r.plate, modelo: r.modelo, direccion: 'control_to_web', precio_anterior: Number(r.webPrice), precio_nuevo: Number(r.controlPrice), resultado: 'exitoso', detalle: 'Aplicado en WEB' }); }
        else { failed += 1; detail.push(`${r.plate}: sin confirmación de CARWIN.CL; trata como fallido.`); void logHistory({ patente: r.plate, modelo: r.modelo, direccion: 'control_to_web', precio_anterior: Number(r.webPrice), precio_nuevo: Number(r.controlPrice), resultado: 'fallido', detalle: 'Sin confirmación por patente' }); }
      }
      await query();
    }
    setSyncResult({ updated, failed, detail });
    if (failed && !updated) setError(`La sincronización no guardó ningún precio. ${detail[0] ?? ''}`);
    setSyncing(false);
    setShowSimulation(false);
    setSelected(new Set());
    if (updated && toControl) await onRefresh();
  };
  const exportCsv = (simulation = false) => {
    const cell = (v: unknown) => { const raw = String(v ?? ''); const safe = typeof v === 'string' && /^[=+@\-\t\r]/.test(raw) ? "'" + raw : raw; return '"' + safe.replace(/"/g, '""') + '"'; };
    const data = simulation ? candidates.map(r => [lastQuery, r.plate, r.marca, r.modelo, direction === 'web' ? 'WEB → CONTROL' : 'CONTROL → WEB', direction === 'web' ? r.controlPrice : r.webPrice, direction === 'web' ? r.webPrice : r.controlPrice]) : visibleRows.map(r => [lastQuery, r.plate, r.marca, r.modelo, r.anio, r.controlPrice, r.webPrice, r.diff, matchLabel(r)]);
    const header = simulation ? ['Consulta','Patente','Marca','Modelo','Dirección (simulación)','Actual','Propuesto'] : ['Consulta','Patente','Marca','Modelo','Año','CONTROL','WEB','Diferencia CLP','Estado'];
    const blob = new Blob(['\uFEFF' + [header, ...data].map(row => row.map(cell).join(';')).join('\r\n')], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = simulation ? 'CARWIN-simulacion.csv' : 'CARWIN-inventario.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const selectable = visibleRows.filter(eligible);
  const allVisibleSelected = selectable.length > 0 && selectable.every((r) => selected.has(r.plate));
  const toggleAll = () => {
    setSelected((current) => {
      const next = new Set(current);
      if (allVisibleSelected) selectable.forEach((r) => next.delete(r.plate));
      else selectable.forEach((r) => next.add(r.plate));
      return next;
    });
  };
  const toggleRow = (plate: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(plate)) next.delete(plate); else next.add(plate);
      return next;
    });
  };

  const sortIcon = (key: SortKey) => <ArrowUpDown size={13} style={{ opacity: sortKey === key ? 1 : 0.4, verticalAlign: 'middle' }} />;

  return (
    <section className="page-heading" style={{ display: 'block' }}>
      <div style={{ background: 'linear-gradient(145deg,#0c2a4d,#081d3a)', border: '1px solid #2a9df4', borderRadius: 16, padding: 20, marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <p style={{ color: '#00E5FF', fontSize: 11, letterSpacing: 1.5, fontWeight: 700, margin: 0 }}>CARWIN CONNECT PRO 4.0 · SINCRONIZACIÓN BIDIRECCIONAL CON HISTORIAL</p>
            <h2 style={{ color: '#fff', margin: '4px 0 2px', fontSize: 22 }}>Conexión CONTROL ↔ CARWIN.CL</h2>
            <p style={{ color: '#9fb6cf', fontSize: 13, margin: 0 }}>
              {lastQuery ? `Última consulta exitosa: ${lastQuery}` : 'Compara inventarios por patente normalizada.'}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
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

        {s && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10, marginTop: 16 }}>
              {stats.map((st) => (
                <div key={st.label} style={{ background: '#0a2138', border: `1px solid ${st.color}55`, borderRadius: 12, padding: '10px 12px', display: 'flex', flexDirection: 'column', minHeight: 92 }}>
                  <small style={{ color: '#9fb6cf', fontSize: 11 }}>{st.label}</small>
                  <strong style={{ display: 'block', color: st.color, fontSize: 24, marginTop: 'auto', fontVariantNumeric: 'tabular-nums' }}>{st.value}</strong>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap', alignItems: 'center' }}>
              <div className="search-box" style={{ flex: '1 1 240px', margin: 0 }}>
                <Search size={19} />
                <input value={query0} onChange={(e) => setQuery0(e.target.value)} placeholder="Buscar por patente, marca o modelo..." />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              {filters.map((f) => (
                <button key={f.key} onClick={() => setFilter(f.key)} style={{
                  background: filter === f.key ? '#00AFC0' : '#0a2138', color: filter === f.key ? '#061426' : '#9fb6cf',
                  border: `1px solid ${filter === f.key ? '#00E5F2' : '#2a4a72'}`, borderRadius: 999,
                  padding: '6px 13px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                }}>{f.label}</button>
              ))}
            </div>

            {(error || loading) && <p style={{color:'#ffd45e'}}>Datos de la última consulta; vuelve a consultar antes de simular.</p>}
            <div style={{display:'flex', flexWrap:'wrap', gap:10, marginTop:16, alignItems:'center'}}>
              <button onClick={() => exportCsv()} disabled={!visibleRows.length}>Exportar CSV para Excel</button>
              <button onClick={() => {setSelected(new Set(report.rows.filter(eligible).map(r => r.plate))); setShowSimulation(false);}}>Seleccionar todas las diferencias válidas</button>
              <select aria-label="Dirección de sincronización" value={direction} onChange={e => {setDirection(e.target.value === 'web' ? 'web' : 'control'); setShowSimulation(false);}}><option value="web">WEB → CONTROL</option><option value="control">CONTROL → WEB</option></select>
              <button style={{background:'#7C00FF',color:'#fff',padding:'10px',borderRadius:8}} disabled={!candidates.length || loading || !!error || pending} onClick={() => setShowSimulation(true)}>Simular ({candidates.length})</button>
              {<button onClick={() => void syncPrices()} disabled={!candidates.length || syncing || loading || !!error || pending} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#00C853', color: '#fff', fontWeight: 700, padding: '10px 18px', borderRadius: 10, border: '2px solid #00E676', cursor: syncing ? 'wait' : 'pointer', boxShadow: '0 6px 18px rgba(0,200,83,.35)' }}>
                <UploadCloud size={17} /> {syncing ? 'SINCRONIZANDO...' : `SINCRONIZAR PRECIOS (${candidates.length})`}
              </button>}
              <button onClick={() => {setSelected(new Set());setShowSimulation(false);}}>Limpiar selección</button>
            </div>
            {showSimulation && !error && !loading && !pending && <div style={{border:'1px solid #a78bfa',borderRadius:12,padding:14,marginTop:14,color:'#fff'}}>
              <strong>MODO SIMULACIÓN — NO SE MODIFICARÁN DATOS</strong>
              <p>{direction === 'web' ? 'WEB → CONTROL' : 'CONTROL → WEB'} · {candidates.length} vehículos</p>
              {candidates.map(r => <p key={r.plate}>{r.plate} · {r.marca} {r.modelo}: {money((direction === 'web' ? r.controlPrice : r.webPrice)!)} → {money((direction === 'web' ? r.webPrice : r.controlPrice)!)}</p>)}
              <button onClick={() => exportCsv(true)}>Exportar propuesta CSV</button> <button onClick={() => setShowSimulation(false)}>Cerrar</button>
              {direction === 'web' && <p style={{color:'#a78bfa',fontSize:12,marginTop:8}}>Con la selección hecha, usa el botón verde SINCRONIZAR PRECIOS para aplicar los cambios reales.</p>}
              {direction === 'control' && <p style={{color:'#a78bfa',fontSize:12,marginTop:8}}>Simulación de CONTROL → WEB. Con la selección hecha, el botón verde SINCRONIZAR PRECIOS aplicará los cambios reales vía API de CARWIN.CL.</p>}
            </div>}
            {syncResult && <div style={{border:`2px solid ${syncResult.failed ? '#ffb000' : '#00E676'}`,borderRadius:12,padding:14,marginTop:14,color:'#fff',background:syncResult.failed ? '#3a2a08' : '#083d2a'}}>
              <strong>{syncResult.failed ? `Sincronización con observaciones: ${syncResult.updated} actualizado(s), ${syncResult.failed} con error` : `Sincronización exitosa: ${syncResult.updated} precio(s) actualizado(s)`}</strong>
              {syncResult.detail.map((d, i) => <p key={i} style={{margin:'6px 0 0',fontSize:13}}>{d}</p>)}
              <button onClick={() => setSyncResult(null)} style={{marginTop:10}}>Cerrar</button>
            </div>}
            <div style={{ overflowX: 'auto', marginTop: 14 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 850 }}>
                <thead>
                  <tr style={{ color: '#00E5FF', fontSize: 12, textAlign: 'left' }}>
                    <th style={{ padding: '8px 10px' }}>
                      <input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} aria-label="Seleccionar todos" />
                    </th>
                    <th style={{ padding: '8px 10px' }}>Patente</th>
                    <th style={{ padding: '8px 10px', cursor: 'pointer' }} onClick={() => toggleSort('marca')}>Marca {sortIcon('marca')}</th>
                    <th style={{ padding: '8px 10px', cursor: 'pointer' }} onClick={() => toggleSort('modelo')}>Modelo {sortIcon('modelo')}</th>
                    <th style={{ padding: '8px 10px', cursor: 'pointer' }} onClick={() => toggleSort('anio')}>Año {sortIcon('anio')}</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', cursor: 'pointer' }} onClick={() => toggleSort('controlPrice')}>Precio CONTROL {sortIcon('controlPrice')}</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', cursor: 'pointer' }} onClick={() => toggleSort('webPrice')}>Precio WEB {sortIcon('webPrice')}</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', cursor: 'pointer' }} onClick={() => toggleSort('diff')}>Dif. CLP {sortIcon('diff')}</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>Dif. %</th>
                    <th style={{ padding: '8px 10px', cursor: 'pointer' }} onClick={() => toggleSort('match')}>Estado {sortIcon('match')}</th>
                    <th style={{ padding: '8px 10px' }}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((r) => (
                    <tr key={r.key ?? r.plate} style={{ borderTop: '1px solid #1d3a5c', color: '#e8f0fa', fontSize: 14, background: r.duplicated ? '#2a1a4a33' : undefined }}>
                      <td style={{ padding: '9px 7px' }}>
                        <input type="checkbox" disabled={!eligible(r)} checked={eligible(r) && selected.has(r.plate)} onChange={() => toggleRow(r.plate)} aria-label={`Seleccionar ${r.plate}`} />
                      </td>
                      <td style={{ padding: '9px 7px', fontWeight: 700 }}>{r.plate}</td>
                      <td style={{ padding: '9px 7px' }}>{r.marca}</td>
                      <td style={{ padding: '9px 7px' }}>{r.modelo}</td>
                      <td style={{ padding: '9px 7px' }}>{r.anio ?? '—'}</td>
                      <td style={{ padding: '9px 7px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{r.controlPrice === null ? '—' : money(r.controlPrice)}</td>
                      <td style={{ padding: '9px 7px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{r.webPrice === null ? '—' : money(r.webPrice)}</td>
                      <td style={{ padding: '9px 7px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: r.diff === null ? '#9fb6cf' : r.diff === 0 ? '#53efb2' : r.diff > 0 ? '#ffb000' : '#ff8795', fontWeight: 700 }}>
                        {r.diff === null ? '—' : signMoney(r.diff)}
                      </td>
                      <td style={{ padding: '9px 7px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: r.diffPct === null ? '#9fb6cf' : r.diffPct === 0 ? '#53efb2' : r.diffPct > 0 ? '#ffb000' : '#ff8795' }}>
                        {r.diffPct === null ? '—' : `${r.diffPct > 0 ? '+' : ''}${pct(r.diffPct)}`}
                      </td>
                      <td style={{ padding: '9px 7px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: matchColor(r) }}>
                          {(!r.plate || r.duplicated || r.match === 'invalid' || r.controlStatus === 'sold' || r.controlStatus === 'removed') ? <><Copy size={14} /> {matchLabel(r)}</> :
                            r.match === 'ok' ? <><CheckCircle2 size={14} /> Coincide</> :
                            r.match === 'price' ? <><AlertTriangle size={14} /> Precio distinto</> :
                            r.match === 'only_control' ? <><CarFront size={14} /> Pendiente publicar</> :
                            <><Globe size={14} /> Solo WEB</>}
                        </span>
                      </td>
                      <td style={{ padding: '9px 7px' }}>
                        <button
                          onClick={() => window.open('https://carwin.cl', '_blank', 'noopener,noreferrer')}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#0757A6', border: '1px solid #38B6FF', color: '#fff', borderRadius: 8, padding: '6px 10px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                          title="Abrir carwin.cl"
                        >
                          <ExternalLink size={13} /> Ver
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!visibleRows.length && <p style={{ color: '#9fb6cf', fontSize: 13, padding: '14px 4px' }}>No hay vehículos para este filtro o búsqueda.</p>}
            </div>
            <p style={{ color: '#9fb6cf', fontSize: 12, marginTop: 10 }}>
              Diferencia = precio CONTROL − precio WEB (referencia comercial). Los registros con patentes duplicadas, vacías o ambiguas quedan excluidos de cualquier propuesta. La sincronización actualiza solo sale_price de vehículos activos; no modifica costos, gastos, ventas, fotos ni CARWIN.CL.
            </p>

            <div style={{ marginTop: 24, borderTop: '2px solid #2a4a72', paddingTop: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <h3 style={{ color: '#D6AD54', margin: 0, fontSize: 17 }}>Historial de sincronizaciones</h3>
                <button
                  onClick={() => {
                    const cell = (v: unknown) => { const raw = String(v ?? ''); const safe = typeof v === 'string' && /^[=+@\\-\\t\\r]/.test(raw) ? "'" + raw : raw; return '"' + safe.replace(/"/g, '""') + '"'; };
                    const rows = history.filter((h) => historyFilter === 'all' || h.resultado === historyFilter).filter((h) => !historyQuery.trim() || `${h.patente} ${h.modelo} ${h.user_email}`.toLowerCase().includes(historyQuery.trim().toLowerCase()));
                    const header = ['Fecha','Usuario','Patente','Modelo','Dirección','Precio anterior','Precio nuevo','Resultado','Detalle'];
                    const data = rows.map((h) => [new Date(h.synced_at).toLocaleString('es-CL'), h.user_email, h.patente, h.modelo, h.direccion === 'web_to_control' ? 'WEB → CONTROL' : 'CONTROL → WEB', h.precio_anterior, h.precio_nuevo, h.resultado, h.detalle]);
                    const blob = new Blob(['\\ufeff' + [header, ...data].map((row) => row.map(cell).join(';')).join('\\r\\n')], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'CARWIN-historial-sync.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
                  }}
                  disabled={!history.length}
                  style={{ background: '#0757A6', color: '#fff', border: '1px solid #38B6FF', borderRadius: 8, padding: '7px 12px', fontWeight: 700, fontSize: 12, cursor: history.length ? 'pointer' : 'not-allowed' }}
                >
                  Exportar CSV
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                {([['all', 'Todas'], ['exitoso', 'Exitosas'], ['fallido', 'Fallidas'], ['parcial', 'Parciales']] as const).map(([key, label]) => (
                  <button key={key} onClick={() => setHistoryFilter(key)} style={{
                    background: historyFilter === key ? '#D6AD54' : '#0a2138', color: historyFilter === key ? '#061426' : '#9fb6cf',
                    border: `1px solid ${historyFilter === key ? '#D6AD54' : '#2a4a72'}`, borderRadius: 999,
                    padding: '5px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                  }}>{label}</button>
                ))}
                <input value={historyQuery} onChange={(e) => setHistoryQuery(e.target.value)} placeholder="Buscar patente, modelo o usuario..." style={{ flex: '1 1 200px', background: '#061426', border: '1px solid #6AA8E0', borderRadius: 8, color: '#fff', padding: '7px 10px', fontSize: 13 }} />
              </div>
              <div style={{ overflowX: 'auto', marginTop: 12 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 760 }}>
                  <thead>
                    <tr style={{ color: '#D6AD54', fontSize: 12, textAlign: 'left' }}>
                      <th style={{ padding: '7px 8px' }}>Fecha</th>
                      <th style={{ padding: '7px 8px' }}>Usuario</th>
                      <th style={{ padding: '7px 8px' }}>Patente</th>
                      <th style={{ padding: '7px 8px' }}>Modelo</th>
                      <th style={{ padding: '7px 8px' }}>Dirección</th>
                      <th style={{ padding: '7px 8px', textAlign: 'right' }}>Anterior</th>
                      <th style={{ padding: '7px 8px', textAlign: 'right' }}>Nuevo</th>
                      <th style={{ padding: '7px 8px' }}>Resultado</th>
                      <th style={{ padding: '7px 8px' }}>Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history
                      .filter((h) => historyFilter === 'all' || h.resultado === historyFilter)
                      .filter((h) => !historyQuery.trim() || `${h.patente} ${h.modelo} ${h.user_email}`.toLowerCase().includes(historyQuery.trim().toLowerCase()))
                      .map((h) => (
                      <tr key={h.id} style={{ borderTop: '1px solid #1d3a5c', color: '#e8f0fa', fontSize: 13 }}>
                        <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>{new Date(h.synced_at).toLocaleString('es-CL')}</td>
                        <td style={{ padding: '8px' }}>{h.user_email}</td>
                        <td style={{ padding: '8px', fontWeight: 700 }}>{h.patente}</td>
                        <td style={{ padding: '8px' }}>{h.modelo}</td>
                        <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>{h.direccion === 'web_to_control' ? 'WEB → CONTROL' : 'CONTROL → WEB'}</td>
                        <td style={{ padding: '8px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{money(h.precio_anterior)}</td>
                        <td style={{ padding: '8px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{money(h.precio_nuevo)}</td>
                        <td style={{ padding: '8px', fontWeight: 700, color: h.resultado === 'exitoso' ? '#53efb2' : h.resultado === 'fallido' ? '#ff8795' : '#ffd45e' }}>
                          {h.resultado.charAt(0).toUpperCase() + h.resultado.slice(1)}
                        </td>
                        <td style={{ padding: '8px', fontSize: 12, color: '#9fb6cf' }}>{h.detalle}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!history.filter((h) => historyFilter === 'all' || h.resultado === historyFilter).filter((h) => !historyQuery.trim() || `${h.patente} ${h.modelo} ${h.user_email}`.toLowerCase().includes(historyQuery.trim().toLowerCase())).length && (
                  <p style={{ color: '#9fb6cf', fontSize: 13, padding: '10px 4px' }}>No hay sincronizaciones registradas para este filtro.</p>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

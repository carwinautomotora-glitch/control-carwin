import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowDownRight, ArrowUpRight, Banknote, BookOpenCheck, CalendarDays,
  CarFront, Check, ChevronDown, FileSpreadsheet, Landmark, ListChecks, PieChart,
  Scale, TrendingUp, Upload, Wallet,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { money } from '@/lib/format';
import { leerBalance, leerResultadosMensuales } from '@/lib/finanzas/importarBalance';
type Month = { id: string; month_start: string; month_label: string; is_closed: boolean };
type CategoryAmount = { id: string; month_start: string; category: string; amount: number };
type Metric = { id: string; month_start: string; metric_key: string; amount: number };
type PendingItem = { id: string; month_start: string; account_code: string | null; title: string; detail: string; amount: number; status: 'pending' | 'completed' };
type Account = { id: string; as_of: string; account_code: string; account_name: string; asset: number; liability: number; expense: number; income: number };
type TabKey = 'resumen' | 'balance' | 'resultados' | 'inversion' | 'gastos' | 'pendientes' | 'importar';
type Toast = { kind: 'ok' | 'error'; message: string } | null;

const CATEGORY_LABELS: Record<string, string> = { vehiculos: 'Vehículos', activo_fijo: 'Oficina y equipos', honorarios: 'Honorarios', comisiones: 'Comisiones', arriendos: 'Arriendos y estacionamiento', garantias: 'Garantías', tramites: 'Trámites y notaría', fondos_rendir: 'Fondos por rendir', proveedores: 'Proveedores', operacion: 'Operación', traspasos: 'Traspasos', depositos: 'Depósitos', capital: 'Capital (acciones)' };
const METRIC_LABELS: Record<string, [string, string]> = { stock_value: ['Vehículos en stock', 'Valor de compra de los autos'], partner_debt: ['Deuda con el socio', 'Cuenta corriente pendiente'], total_expense: ['Gastos acumulados', 'Según el balance al cierre'], total_income: ['Ingresos acumulados', 'Hasta el cierre cargado'] };
const asNumber = (value: string) => Number(value.replace(/\./g, '').replace(',', '.')) || 0;
const nextMonth = (value: string) => { const date = new Date(`${value}T12:00:00`); date.setMonth(date.getMonth() + 1); return date.toISOString().slice(0, 10); };

const TABS: { key: TabKey; label: string; color: string; icon: typeof PieChart }[] = [
  { key: 'resumen', label: 'Resumen', color: '#00B0FF', icon: PieChart },
  { key: 'balance', label: 'Balance', color: '#9C6ADE', icon: Scale },
  { key: 'resultados', label: 'Resultados', color: '#22C55E', icon: TrendingUp },
  { key: 'inversion', label: 'Inversión', color: '#D4AF37', icon: Wallet },
  { key: 'gastos', label: 'Gastos', color: '#F97316', icon: Landmark },
  { key: 'pendientes', label: 'Pendientes', color: '#EF4444', icon: ListChecks },
  { key: 'importar', label: 'Importar Excel', color: '#D4AF37', icon: FileSpreadsheet },
];



export function BalanceResumen({ isAdmin = true }: { isAdmin?: boolean } = {}) {
  const [tab, setTab] = useState<TabKey>('resumen');
  const [months, setMonths] = useState<Month[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<CategoryAmount[]>([]);
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [pending, setPending] = useState<PendingItem[]>([]);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [toast, setToast] = useState<Toast>(null);
  const [monthlyResults, setMonthlyResults] = useState<{
  month_start: string;
  ventas: number;
  costo_venta: number;
  margen: number;
  resultado_operacional: number;
  resultado_neto: number;
}[]>([]);

  const notify = useCallback((kind: 'ok' | 'error', message: string) => {
    setToast({ kind, message });
    window.setTimeout(() => setToast(null), 3800);
  }, []);

  const load = useCallback(async () => {
    const [monthResult, accountResult, categoryResult, metricResult, pendingResult, monthlyResultData] = await Promise.all([
      supabase.from('carwin_balance_months').select('id, month_start, month_label, is_closed').order('month_start'),
      supabase.from('carwin_balance_accounts').select('id, as_of, account_code, account_name, asset, liability, expense, income').order('as_of').order('account_code'),
      supabase.from('carwin_balance_category_amounts').select('id, month_start, category, amount').order('month_start'),
      supabase.from('carwin_balance_metrics').select('id, month_start, metric_key, amount').order('month_start'),
      supabase.from('carwin_balance_pending_items').select('id, month_start, account_code, title, detail, amount, status').order('updated_at', { ascending: false }),
  supabase.from('carwin_balance_monthly_results').select('month_start, ventas, costo_venta, margen, resultado_operacional, resultado_neto').order('month_start'),  ]);
if (
  monthResult.error ||
  accountResult.error ||
  categoryResult.error ||
  metricResult.error ||
  pendingResult.error ||
  monthlyResultData.error
) {
  setStatus('error');
  return;
}
    const loadedMonths = (monthResult.data ?? []) as Month[];
    setMonths(loadedMonths);
    setMonthlyResults(
  (monthlyResultData.data ?? []).map(row => ({
    month_start: row.month_start,
    ventas: Number(row.ventas),
    costo_venta: Number(row.costo_venta),
    margen: Number(row.margen),
    resultado_operacional: Number(row.resultado_operacional),
    resultado_neto: Number(row.resultado_neto),
  }))
);
    setAccounts(((accountResult.data ?? []) as Account[]).map((row) => ({ ...row, asset: Number(row.asset), liability: Number(row.liability), expense: Number(row.expense), income: Number(row.income) })));
    setCategories((categoryResult.data ?? []).map((row) => ({ ...row, amount: Number(row.amount) })) as CategoryAmount[]);
    setMetrics((metricResult.data ?? []).map((row) => ({ ...row, amount: Number(row.amount) })) as Metric[]);
    setPending((pendingResult.data ?? []).map((row) => ({ ...row, amount: Number(row.amount) })) as PendingItem[]);
    setSelectedMonth((current) => {
      if (current && loadedMonths.some((m) => m.month_start === current)) return current;
      const withData = new Set<string>([
        ...((accountResult.data ?? []) as Account[]).map((a) => `${a.as_of.slice(0, 7)}-01`),
        ...((metricResult.data ?? []) as Metric[]).map((m) => m.month_start),
        ...((pendingResult.data ?? []) as PendingItem[]).map((p) => p.month_start),
      ]);
      const candidates = loadedMonths.filter((m) => withData.has(m.month_start));
      return (candidates.length ? candidates[candidates.length - 1] : loadedMonths[loadedMonths.length - 1])?.month_start ?? '';
    });
    setStatus('ready');
  }, []);

  useEffect(() => { void load(); }, [load]);

 const cierreAsOf = useMemo(() => {
  const asOfs = [...new Set(
    accounts
      .filter((a) =>
        a.as_of.slice(0, 7) === selectedMonth.slice(0, 7)
      )
      .map((a) => a.as_of)
  )].sort();

  return asOfs[asOfs.length - 1] ?? null;
}, [accounts, selectedMonth]);
  const cierreAccounts = useMemo(() => accounts.filter((a) => a.as_of === cierreAsOf), [accounts, cierreAsOf]);
  const cierreMonth = cierreAsOf ? `${cierreAsOf.slice(0, 7)}-01` : null;

  const currentMetrics = useMemo(() => metrics.filter((item) => item.month_start === selectedMonth), [metrics, selectedMonth]);
  const currentCategories = useMemo(() => categories.filter((item) => item.month_start === selectedMonth), [categories, selectedMonth]);
  const currentPending = useMemo(() => pending.filter((item) => item.month_start === selectedMonth), [pending, selectedMonth]);
  const metricValue = (key: string) => currentMetrics.find((item) => item.metric_key === key)?.amount ?? null;

  const sumAsset = (list: Account[]) => list.reduce((acc, a) => acc + a.asset, 0);
  const sumLiability = (list: Account[]) => list.reduce((acc, a) => acc + a.liability, 0);

  const summary = useMemo(() => {
    if (!cierreAccounts.length) return null;
    const banco = sumAsset(cierreAccounts.filter((a) => a.account_name.toLowerCase().includes('banco')));
    const vehiculos = cierreAccounts.find((a) => a.account_code === '1108001')?.asset ?? null;
    const totalActivos = sumAsset(cierreAccounts);
   const totalPasivos = sumLiability(cierreAccounts.filter((a) => !a.account_code.startsWith('3')));
    const deudaSocio = cierreAccounts.find((a) => a.account_code === '2106009')?.liability ?? null;
    const acumulado = cierreAccounts.reduce((acc, a) => acc + a.income - a.expense, 0);
    return { banco, vehiculos, totalActivos, totalPasivos, patrimonioNeto: totalActivos - totalPasivos, deudaSocio, acumulado };
  }, [cierreAccounts]);

 const monthlyResult = (month: string): number | null => {
  return monthlyResults.find(
    row => row.month_start === month
  )?.resultado_neto ?? null;
};
 

  const saveMetric = async (key: string, value: number) => {
    if (!isAdmin) return;
    const existing = currentMetrics.find((item) => item.metric_key === key);
    const result = existing
      ? await supabase.from('carwin_balance_metrics').update({ amount: value, updated_at: new Date().toISOString() }).eq('id', existing.id).select().maybeSingle()
      : await supabase.from('carwin_balance_metrics').insert({ month_start: selectedMonth, metric_key: key, amount: value }).select().maybeSingle();
    if (result.error || !result.data) { notify('error', `No se pudo guardar el monto: ${result.error?.message ?? 'error desconocido'}.`); return; }
    const saved = { ...result.data, amount: Number(result.data.amount) } as Metric;
    setMetrics((items) => existing ? items.map((item) => item.id === existing.id ? saved : item) : [...items, saved]);
    notify('ok', 'Monto actualizado correctamente.');
  };

  const saveCategoryForMonth = async (month: string, category: string, value: number) => {
    if (!isAdmin) return;
    const existing = categories.find((item) => item.month_start === month && item.category === category);
    const result = existing
      ? await supabase.from('carwin_balance_category_amounts').update({ amount: value, updated_at: new Date().toISOString() }).eq('id', existing.id).select().maybeSingle()
      : await supabase.from('carwin_balance_category_amounts').insert({ month_start: month, category, amount: value }).select().maybeSingle();
    if (result.error || !result.data) { notify('error', `No se pudo guardar el monto: ${result.error?.message ?? 'error desconocido'}.`); return; }
    const saved = { ...result.data, amount: Number(result.data.amount) } as CategoryAmount;
    setCategories((items) => existing ? items.map((item) => item.id === existing.id ? saved : item) : [...items, saved]);
    notify('ok', 'Monto actualizado correctamente.');
  };

  const addMonth = async () => {
    if (!isAdmin) return;
    const start = nextMonth(months[months.length - 1]?.month_start ?? selectedMonth);
    const label = new Date(`${start}T12:00:00`).toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
    const result = await supabase.from('carwin_balance_months').insert({ month_start: start, month_label: label }).select().maybeSingle();
    if (result.error || !result.data) { notify('error', `No se pudo agregar el mes: ${result.error?.message ?? 'error desconocido'}.`); return; }
    setMonths((items) => [...items, result.data as Month]);
    setSelectedMonth(start);
    notify('ok', `Mes ${label} agregado al balance.`);
  };

  const updatePending = async (item: PendingItem, patch: Partial<PendingItem>) => {
    if (!isAdmin) return;
    const result = await supabase.from('carwin_balance_pending_items').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', item.id).select().maybeSingle();
    if (result.error || !result.data) { notify('error', `No se pudo guardar el cambio: ${result.error?.message ?? 'error desconocido'}.`); return; }
    setPending((items) => items.map((entry) => entry.id === item.id ? { ...result.data, amount: Number(result.data.amount) } as PendingItem : entry));
    notify('ok', 'Pendiente actualizado.');
  };

  if (status === 'loading') return <section className="cfp"><p className="cfp-muted">Cargando información financiera...</p></section>;
  if (status === 'error') return <section className="cfp"><div className="cfp-error-strip"><AlertTriangle size={20} /><div><strong>No pudimos cargar el balance</strong><p>Recarga la página para intentarlo de nuevo.</p></div></div></section>;

  const noCierre = !summary;

  return <section className="cfp">
    <style>{cfpStyles}</style>

    <div className="cfp-toolbar">
      <div className="cfp-toolbar-left">
        <Wallet size={20} />
        <div>
          <strong>CARWIN FINANZAS PRO 2.0</strong>
          <small>{cierreAsOf ? `Cierre del período: ${new Date(`${cierreAsOf}T12:00:00`).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Sin cierres contables cargados'}</small>
        </div>
      </div>
      <label className="cfp-month">
        <CalendarDays size={16} />
        <select value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}>
          {months.map((month) => <option key={month.month_start} value={month.month_start}>{month.month_label}</option>)}
        </select>
      </label>
      {isAdmin && <button className="cfp-add-month" onClick={() => void addMonth()}>Agregar mes</button>}
    </div>

    <nav className="cfp-tabs">
      {TABS.map(({ key, label, color, icon: Icon }) => (
        <button key={key} className={tab === key ? 'active' : ''} style={{ ['--tab-color' as string]: color }} onClick={() => setTab(key)}>
          <Icon size={26} />
          <span>{label}</span>
        </button>
      ))}
    </nav>

    {tab === 'resumen' && <ResumenTab summary={summary} noCierre={noCierre} cierreMonth={cierreMonth} selectedMonth={selectedMonth} monthlyResult={monthlyResult(selectedMonth)} metricPartnerDebt={metricValue('partner_debt')} accounts={cierreAccounts} categories={currentCategories} />}
    {tab === 'balance' && <BalanceTab summary={summary} noCierre={noCierre} accounts={cierreAccounts} />}
{tab === 'resultados' && (
  <ResultadosTab
    noCierre={noCierre}
    accounts={cierreAccounts}
    monthlyResult={monthlyResult(selectedMonth)}
    acumulado={summary?.acumulado ?? null}
    metrics={currentMetrics}
    isAdmin={isAdmin}
    onSaveMetric={saveMetric}
    datosMes={monthlyResults.find(
      row => row.month_start === selectedMonth
    )}
  />
)}
    {tab === 'inversion' && (
  <InversionTab
    summary={summary}
    accounts={cierreAccounts}
    cierreAsOf={cierreAsOf}
  />
)}
    {tab === 'gastos' && <GastosTab months={months} categories={categories} currentCategories={currentCategories} isAdmin={isAdmin} onSaveCategory={saveCategoryForMonth} />}
    {tab === 'pendientes' && <PendientesTab items={currentPending} isAdmin={isAdmin} onUpdate={updatePending} />}
{tab === 'importar' && <ImportarTab isAdmin={isAdmin} onSaved={load} />}

    {toast && <div className={`cfp-toast ${toast.kind}`}>{toast.kind === 'ok' ? <Check size={16} /> : <AlertTriangle size={16} />}{toast.message}</div>}
  </section>;
}

function NoInfo({ text = 'Sin información' }: { text?: string }) {
  return <span className="cfp-noinfo">{text}</span>;
}

function StatCard({ label, detail, value, accent, icon: Icon, invert }: {
  label: string; detail: string; value: number | null; accent: string; icon: typeof Wallet; invert?: boolean;
}) {
  const negative = value !== null && (invert ? value > 0 : value < 0);
  return <article className="cfp-card">
    <header style={{ color: accent }}><Icon size={18} /><span>{label}</span></header>
    <strong className={`cfp-amount ${negative ? 'neg' : ''}`}>
      {value === null ? <NoInfo /> : money(value)}
    </strong>
    <small>{detail}</small>
  </article>;
}

function BarRow({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? Math.max(0, (value / total) * 100) : 0;
  return <div className="cfp-bar-row">
    <div className="cfp-bar-head"><span>{label}</span><strong>{money(value)}</strong></div>
    <div className="cfp-bar-track"><i style={{ width: `${pct}%`, background: color }} /></div>
    <small>{pct.toFixed(1)}%</small>
  </div>;
}

function ResumenTab({ summary, noCierre, cierreMonth, selectedMonth, monthlyResult, metricPartnerDebt, accounts, categories }: {
  summary: { banco: number | null; vehiculos: number | null; totalActivos: number; totalPasivos: number; patrimonioNeto: number; deudaSocio: number | null; acumulado: number } | null;
  noCierre: boolean; cierreMonth: string | null; selectedMonth: string; monthlyResult: number | null; metricPartnerDebt: number | null;
  accounts: Account[]; categories: CategoryAmount[];
}) {
  const isCierre = cierreMonth === selectedMonth && !!summary;
  const gastoGroups = useMemo(() => {
    const defs: { label: string; color: string; test: (a: Account) => boolean }[] = [
      { label: 'Caja, bancos y fondos', color: '#00B0FF', test: (a) => a.account_code.startsWith('1101') },
      { label: 'Clientes y garantías', color: '#38BDF8', test: (a) => a.account_code.startsWith('1104') },
      { label: 'Anticipos entregados', color: '#FACC15', test: (a) => a.account_code.startsWith('1106') },
      { label: 'Vehículos (stock)', color: '#22C55E', test: (a) => a.account_code === '1108001' },
      { label: 'Tributario', color: '#F97316', test: (a) => a.account_code.startsWith('1109') },
      { label: 'Activos fijos (neto)', color: '#9C6ADE', test: (a) => a.account_code.startsWith('12') },
    ];
    return defs.map((def) => ({ ...def, value: accounts.filter(def.test).reduce((acc, a) => acc + a.asset, 0) })).filter((g) => Math.abs(g.value) > 0.5);
  }, [accounts]);
  const totalActivos = summary?.totalActivos ?? 0;
  const gastoTotal = categories.reduce((acc, c) => acc + c.amount, 0);

  return <div className="cfp-panel">
    <div className="cfp-grid-4">
      <StatCard label="Saldo bancario al cierre" detail={isCierre ? 'Cuentas bancarias al último cierre' : 'Requiere cierre contable del mes'} value={isCierre ? summary?.banco ?? null : null} accent="#00B0FF" icon={Banknote} />
      <StatCard label="Capital invertido en vehículos" detail={isCierre ? 'Cuenta Vehículos al cierre' : 'Requiere cierre contable del mes'} value={isCierre ? summary?.vehiculos ?? null : null} accent="#38BDF8" icon={CarFront} />
      <StatCard label="Total activos" detail="Todo lo que la empresa posee" value={isCierre ? summary?.totalActivos ?? null : null} accent="#22C55E" icon={ArrowUpRight} />
      <StatCard label="Total pasivos" detail="Obligaciones al cierre, sin patrimonio" value={isCierre ? summary?.totalPasivos ?? null : null} accent="#EF4444" icon={ArrowDownRight} invert />
      <StatCard label="Patrimonio neto" detail="Activos menos pasivos" value={isCierre ? summary?.patrimonioNeto ?? null : null} accent="#9C6ADE" icon={Scale} />
      <StatCard label="Deuda con el socio" detail={isCierre ? 'Cuenta corriente del socio' : 'Sin información del mes seleccionado'} value={isCierre ? summary?.deudaSocio ?? null : metricPartnerDebt} accent="#F97316" icon={Wallet} />
      <StatCard label="Resultado mensual" detail={monthlyResult === null ? 'Pendiente de cierre' : 'Ingresos menos gastos del mes'} value={monthlyResult} accent="#FACC15" icon={TrendingUp} />
      <StatCard label="Resultado acumulado" detail={isCierre ? 'Histórico según balance de cierre' : 'Requiere cierre contable del mes'} value={isCierre ? summary?.acumulado ?? null : null} accent="#D4AF37" icon={BookOpenCheck} />
    </div>

    {noCierre && <div className="cfp-note"><AlertTriangle size={16} />Aún no hay cierre contable cargado. Usa la pestaña Importar Excel cuando esté disponible, o consulta meses anteriores.</div>}

    <div className="cfp-charts">
      <section className="cfp-chart-card">
        <h4><PieChart size={16} /> Composición de activos</h4>
        {isCierre && gastoGroups.length
          ? gastoGroups.map((g) => <BarRow key={g.label} label={g.label} value={g.value} total={totalActivos} color={g.color} />)
          : <NoInfo text="Pendiente de cierre" />}
      </section>
      <section className="cfp-chart-card">
        <h4><TrendingUp size={16} /> Movimientos de cuenta del socio</h4>
        {gastoTotal > 0
          ? categories.filter((c) => c.amount !== 0).sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount)).map((c) => (
            <BarRow key={c.id} label={CATEGORY_LABELS[c.category] ?? c.category} value={c.amount} total={gastoTotal} color="#F97316" />
          ))
          : <NoInfo text="Sin información del mes seleccionado" />}
      </section>
    </div>
  </div>;
}

type SummaryShape = { banco: number | null; vehiculos: number | null; totalActivos: number; totalPasivos: number; patrimonioNeto: number; deudaSocio: number | null; acumulado: number };


function InversionTab({ summary, accounts, cierreAsOf }: {
  summary: SummaryShape | null;
  accounts: Account[];
  cierreAsOf: string | null;
}) {
  if (!summary || !cierreAsOf) {
    return (
      <div className="cfp-panel">
        <div className="cfp-note">
          <AlertTriangle size={20} />
          No existe cierre contable para el mes seleccionado.
        </div>
      </div>
    );
  }

  const capital = accounts.find(
    a => a.account_code === '3101001'
  )?.liability ?? null;

  const banco = summary.banco ?? 0;
  const vehiculos = summary.vehiculos ?? 0;
  const total = summary.totalActivos;
  const otros = total - banco - vehiculos;

  const distribucion = [
    { label: 'Inventario de vehículos', value: vehiculos, color: '#0055FF' },
    { label: 'Saldo bancario', value: banco, color: '#00C853' },
    { label: 'Otros activos', value: otros, color: '#94A3B8' },
  ];

  const graficoValido = total > 0 &&
    summary.banco !== null &&
    summary.vehiculos !== null &&
    distribucion.every(d => d.value >= 0);

  const p1 = graficoValido ? vehiculos / total * 100 : 0;
  const p2 = graficoValido ? p1 + banco / total * 100 : 0;

  return (
    <div className="cfp-panel">
      <section className="cfp-chart-card"
        style={{ border: '1px solid #D4AF37', padding: 20 }}>
        <div style={{ color: '#D4AF37', fontSize: 21, fontWeight: 800 }}>
          CARWIN | CONTROL DE INVERSIÓN
        </div>
        <div style={{ color: '#00B0FF', fontSize: 14 }}>
          INFORME EJECUTIVO PARA DIRECTORIO
        </div>
        <small className="cfp-muted">
          Cierre al {new Date(`${cierreAsOf}T12:00:00`).toLocaleDateString('es-CL')}
        </small>
      </section>

      <div className="cfp-grid-4">
        <StatCard
          label="Deuda con el socio"
          detail="Saldo pendiente de cuenta corriente"
          value={summary.deudaSocio}
          accent="#D4AF37"
          icon={Wallet}
        />
        <StatCard
          label="Capital social"
          detail="Capital registrado contablemente"
          value={capital}
          accent="#D4AF37"
          icon={Landmark}
        />
        <StatCard
          label="Inventario de vehículos"
          detail="Recursos registrados en stock"
          value={summary.vehiculos}
          accent="#00B0FF"
          icon={CarFront}
        />
        <StatCard
          label="Saldo bancario"
          detail="Disponibilidad bancaria al cierre"
          value={summary.banco}
          accent="#00C853"
          icon={Banknote}
        />
        <StatCard
          label="Total activos"
          detail="Activos registrados al cierre"
          value={total}
          accent="#00B0FF"
          icon={PieChart}
        />
        <StatCard
          label="Resultado acumulado"
          detail="Resultado contable histórico"
          value={summary.acumulado}
          accent="#EF4444"
          icon={TrendingUp}
        />
        <StatCard
          label="Aportes históricos"
          detail="Pendiente de verificar movimientos"
          value={null}
          accent="#D4AF37"
          icon={ArrowUpRight}
        />
        <StatCard
          label="Devoluciones al socio"
          detail="Pendiente de conciliación"
          value={null}
          accent="#F97316"
          icon={ArrowDownRight}
        />
      </div>

      <section className="cfp-chart-card">
        <h4 style={{ color: '#00B0FF', fontSize: 17 }}>
          <PieChart size={22} />
          DISTRIBUCIÓN DE LOS ACTIVOS
        </h4>

        {graficoValido ? (
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 30,
            padding: '20px 0'
          }}>
            <div style={{
              width: 220,
              height: 220,
              borderRadius: '50%',
              background: `conic-gradient(
                #0055FF 0% ${p1}%,
                #00C853 ${p1}% ${p2}%,
                #94A3B8 ${p2}% 100%
              )`,
              display: 'grid',
              placeItems: 'center'
            }}>
              <div style={{
                width: 158,
                height: 158,
                borderRadius: '50%',
                background: '#141E2E',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <small style={{ color: '#D4AF37' }}>
                  TOTAL ACTIVOS
                </small>
                <strong style={{ fontSize: 19 }}>
                  {money(total)}
                </strong>
              </div>
            </div>

            <div style={{ flex: '1 1 230px', display: 'grid', gap: 20 }}>
              {distribucion.map(d => (
                <div key={d.label}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    color: d.color,
                    fontWeight: 700,
                    fontSize: 15
                  }}>
                    <span>{d.label}</span>
                    <span>{(d.value / total * 100).toFixed(1)}%</span>
                  </div>
                  <strong style={{ fontSize: 21 }}>
                    {money(d.value)}
                  </strong>
                  <div className="cfp-bar-track">
                    <i style={{
                      width: `${d.value / total * 100}%`,
                      background: d.color
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <NoInfo text="Distribución no disponible para este cierre" />
        )}
      </section>

      <div className="cfp-note gold">
        <AlertTriangle size={20} />
        <div>
          <strong>CONTROL Y TRANSPARENCIA FINANCIERA</strong>
          <p>
            La deuda con el socio corresponde al saldo contable
            pendiente, no al total histórico de sus aportes.
            Los aportes y devoluciones requieren conciliación
            de la cuenta corriente del socio.
          </p>
        </div>
      </div>
    </div>
  );
}

function BalanceTab({ summary, noCierre, accounts }: { summary: SummaryShape | null; noCierre: boolean; accounts: Account[] }) {
  const [open, setOpen] = useState<Record<string, boolean>>({ activos: true });
  const groups = [
    { key: 'activos', title: 'Activos', color: '#22C55E', rows: accounts.filter((a) => a.account_code.startsWith('1')), amount: (a: Account) => a.asset, total: summary?.totalActivos ?? 0 },
    { key: 'pasivos', title: 'Pasivos', color: '#EF4444', rows: accounts.filter((a) => a.account_code.startsWith('2')), amount: (a: Account) => a.liability, total: summary?.totalPasivos ?? 0 },
    { key: 'patrimonio', title: 'Patrimonio', color: '#9C6ADE', rows: accounts.filter((a) => a.account_code.startsWith('3')), amount: (a: Account) => a.liability, total: accounts.filter((a) => a.account_code.startsWith('3')).reduce((acc, a) => acc + a.liability, 0) },
  ];
  return <div className="cfp-panel">
    {noCierre && <div className="cfp-note"><AlertTriangle size={16} />No hay cierre contable cargado para mostrar cuentas. Selecciona un mes con cierre disponible.</div>}
    <div className="cfp-balance-totals">
      <div><small>Activos</small><strong>{noCierre ? <NoInfo /> : money(summary?.totalActivos ?? 0)}</strong></div>
      <div><small>Pasivos</small><strong>{noCierre ? <NoInfo /> : money(summary?.totalPasivos ?? 0)}</strong></div>
      <div><small>Patrimonio neto</small><strong>{noCierre ? <NoInfo /> : money(summary?.patrimonioNeto ?? 0)}</strong></div>
    </div>
    {groups.map((group) => (
      <section className="cfp-group" key={group.key}>
        <button className="cfp-group-head" onClick={() => setOpen((s) => ({ ...s, [group.key]: !s[group.key] }))}>
          <span style={{ color: group.color }}><ChevronDown size={18} className={open[group.key] ? '' : 'collapsed'} /> {group.title}</span>
          <strong>{noCierre ? <NoInfo /> : money(group.total)}</strong>
        </button>
        {open[group.key] && (noCierre || !group.rows.length
          ? <p className="cfp-muted cfp-pad"><NoInfo text={noCierre ? 'Pendiente de cierre' : 'Sin cuentas registradas'} /></p>
          : <ul className="cfp-accounts">
              {group.rows.map((a) => (
                <li key={a.id}>
                  <span><code>{a.account_code}</code> {a.account_name}</span>
                  <strong>{money(group.amount(a))}</strong>
                </li>
              ))}
            </ul>)}
      </section>
    ))}
    <p className="cfp-muted cfp-footnote">Las cuentas 3 (capital) se muestran aparte: la suma simple de la columna pasivo del ERP incluye cuentas patrimoniales y no representa los pasivos oficiales.</p>
  </div>;
}


function ResultadosTab({ noCierre, accounts, monthlyResult, acumulado, metrics, isAdmin, onSaveMetric, datosMes }: {
  noCierre: boolean;
  accounts: Account[];
  monthlyResult: number | null;
  acumulado: number | null;
  metrics: Metric[];
  isAdmin: boolean;
  onSaveMetric: (key: string, value: number) => Promise<void>;
  datosMes?: {
    ventas: number;
    costo_venta: number;
    margen: number;
    resultado_operacional: number;
    resultado_neto: number;
  };
}) {
  const ingresos = accounts.filter((a) => a.account_code.startsWith('4'));
  const gastos51 = accounts.filter((a) => a.account_code.startsWith('51'));
  const gastos52 = accounts.filter((a) => a.account_code.startsWith('52'));
  const totalIngresos = ingresos.reduce((acc, a) => acc + a.income, 0);
  const totalGastos = accounts.reduce((acc, a) => acc + a.expense, 0);
  const hasIngresos = accounts.length > 0;
  const metricOf = (key: string) => metrics.find((m) => m.metric_key === key)?.amount ?? null;

  return <div className="cfp-panel">
    <div className="cfp-grid-4">
<StatCard
  label="Ventas del mes"
  detail="Ventas según estado de resultados mensual"
  value={datosMes?.ventas ?? null}
  accent="#22C55E"
  icon={ArrowUpRight}
/>

<StatCard
  label="Costo de venta"
  detail="Costo de vehículos vendidos en el mes"
  value={datosMes?.costo_venta ?? null}
  accent="#FACC15"
  icon={CarFront}
/>

<StatCard
  label="Margen comercial"
  detail={datosMes && datosMes.ventas > 0
    ? `Margen: ${(datosMes.margen / datosMes.ventas * 100).toFixed(2)}%`
    : 'Ventas menos costo de venta'}
  value={datosMes?.margen ?? null}
  accent="#00B0FF"
  icon={TrendingUp}
/>

<StatCard
  label="Resultado operacional"
  detail="Resultado de la operación mensual"
  value={datosMes?.resultado_operacional ?? null}
  accent="#22C55E"
  icon={ArrowUpRight}
/>

<StatCard
  label="Resultado neto del mes"
  detail="Resultado final según informe contable"
  value={monthlyResult}
  accent={monthlyResult !== null && monthlyResult < 0
    ? '#EF4444' : '#22C55E'}
  icon={BookOpenCheck}
/>

<StatCard
  label="Resultado acumulado"
  detail="Histórico según balance de cierre"
  value={hasIngresos ? acumulado : null}
  accent="#D4AF37"
  icon={Scale}
/>
    </div>

    {isAdmin && <section className="cfp-chart-card">
      <h4><ListChecks size={16} /> Indicadores al cierre (edición administrador))</h4>
      <div className="cfp-metric-edit">
        {Object.entries(METRIC_LABELS).map(([key, [label, detail]]) => (
          <EditableCell
            key={key}
            value={metricOf(key)}
            readOnly={!isAdmin}
            onSave={(value) => void onSaveMetric(key, value)}
          />
        ))}
      </div>
      <div className="cfp-metric-labels">
        {Object.entries(METRIC_LABELS).map(([key, [label, detail]]) => <div key={key}><strong>{label}</strong><small>{detail}</small></div>)}
      </div>
    </section>}

    {hasIngresos && !noCierre && <section className="cfp-chart-card">
      <h4><Landmark size={16} /> Detalle de gastos acumulados por tipo</h4>
      <ul className="cfp-accounts">
        {[...gastos51, ...gastos52].filter((a) => a.expense !== 0).map((a) => (
          <li key={a.id}><span><code>{a.account_code}</code> {a.account_name}</span><strong>{money(a.expense)}</strong></li>
        ))}
      </ul>
    </section>}
  </div>;
}

function GastosTab({ months, categories, currentCategories, isAdmin, onSaveCategory }: {
  months: Month[]; categories: CategoryAmount[]; currentCategories: CategoryAmount[]; isAdmin: boolean;
  onSaveCategory: (month: string, category: string, value: number) => Promise<void>;
}) {
  const monthlyTotals = months.map((m) => ({ month: m, total: categories.filter((c) => c.month_start === m.month_start).reduce((acc, c) => acc + c.amount, 0) }));
  const maxTotal = Math.max(...monthlyTotals.map((m) => Math.abs(m.total)), 1);
  const monthTotal = currentCategories.reduce((acc, c) => acc + c.amount, 0);

  return <div className="cfp-panel">
    <div className="cfp-charts">
      <section className="cfp-chart-card">
        <h4><PieChart size={16} /> Distribución del mes seleccionado</h4>
        {monthTotal !== 0
          ? currentCategories.filter((c) => c.amount !== 0).sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount)).map((c) => (
            <BarRow key={c.id} label={CATEGORY_LABELS[c.category] ?? c.category} value={c.amount} total={monthTotal} color="#F97316" />
          ))
          : <NoInfo text="Sin información del mes seleccionado" />}
      </section>
      <section className="cfp-chart-card">
        <h4><TrendingUp size={16} /> Comparativo mensual (gestión operacional)</h4>
        {monthlyTotals.map(({ month, total }) => (
          <div className="cfp-bar-row" key={month.id}>
            <div className="cfp-bar-head"><span>{month.month_label}</span><strong>{total === 0 ? <NoInfo text="Sin registros" /> : money(total)}</strong></div>
            <div className="cfp-bar-track"><i style={{ width: `${(Math.abs(total) / maxTotal) * 100}%`, background: '#F97316' }} /></div>
          </div>
        ))}
      </section>
    </div>

    <section className="cfp-chart-card">
      <h4><CarFront size={16} /> Detalle histórico por categoría (editable)</h4>
      <div className="cfp-table-wrap">
        <table className="cfp-table">
          <thead><tr><th>Categoría</th>{months.map((m) => <th key={m.month_start}>{m.month_label}</th>)}</tr></thead>
          <tbody>
            {Object.entries(CATEGORY_LABELS).map(([category, label]) => (
              <tr key={category}>
                <td>{label}</td>
                {months.map((m) => (
                  <td key={m.month_start}>
                    <EditableCell
                      value={categories.find((c) => c.month_start === m.month_start && c.category === category)?.amount ?? 0}
                      readOnly={!isAdmin}
                      onSave={(value) => { if (!isAdmin) return; void onSaveCategory(m.month_start, category, value); }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {isAdmin && <p className="cfp-muted">Haz clic en cualquier monto para editarlo. Los cambios se validan antes de guardarse.</p>}
    </section>
  </div>;
}

function PendientesTab({ items, isAdmin, onUpdate }: {
  items: PendingItem[]; isAdmin: boolean; onUpdate: (item: PendingItem, patch: Partial<PendingItem>) => Promise<void>;
}) {
  const groups: { key: string; title: string; color: string; icon: typeof Wallet; match: (i: PendingItem) => boolean }[] = [
    { key: 'pago', title: 'Obligaciones de pago', color: '#EF4444', icon: ArrowDownRight, match: (i) => (i.account_code ?? '').startsWith('2') },
    { key: 'recuperar', title: 'Recuperaciones', color: '#22C55E', icon: ArrowUpRight, match: (i) => i.title.startsWith('Recuperar') },
    { key: 'rendir', title: 'Rendiciones', color: '#00B0FF', icon: Wallet, match: (i) => i.title.startsWith('Rendir') },
    { key: 'accion', title: 'Acciones comerciales', color: '#D4AF37', icon: CarFront, match: () => true },
  ];
  if (!items.length) return <div className="cfp-panel"><div className="cfp-note"><ListChecks size={16} />Sin pendientes registrados para el mes seleccionado.</div></div>;
  return <div className="cfp-panel">
    {groups.map((group) => {
      const rows = items.filter(group.match);
      if (!rows.length) return null;
      const Icon = group.icon;
      return <section className="cfp-pending-group" key={group.key}>
        <h4 style={{ color: group.color }}><Icon size={16} /> {group.title} <small>({rows.length})</small></h4>
        <div className="cfp-pending-grid">
          {rows.map((item) => (
            <article className={`cfp-pending-card ${item.status === 'completed' ? 'done' : ''}`} key={item.id}>
              <header>
                {isAdmin && <button className="cfp-check" onClick={() => void onUpdate(item, { status: item.status === 'completed' ? 'pending' : 'completed' })} aria-label="Marcar como realizado">
                  {item.status === 'completed' ? <Check size={13} /> : null}
                </button>}
                <strong>{item.title}</strong>
              </header>
              <p>{item.detail}</p>
              <footer>
                {isAdmin
                  ? <EditableCell value={item.amount} onSave={(value) => void onUpdate(item, { amount: value })} />
                  : <strong>{money(item.amount)}</strong>}
                {item.account_code && <code>{item.account_code}</code>}
              </footer>
            </article>
          ))}
        </div>
      </section>;
    })}
  </div>;
}

function ImportarTab({ isAdmin, onSaved }: {
  isAdmin: boolean;
  onSaved: () => Promise<void>;
}) {
  type Balance = Awaited<ReturnType<typeof leerBalance>>;

  const [eeff, setEeff] = useState<File | null>(null);
  const [analisis, setAnalisis] = useState<File | null>(null);
  const [preview, setPreview] = useState<Balance | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
const [guardando, setGuardando] = useState(false);
const [guardado, setGuardado] = useState(false);
const [mensajeGuardado, setMensajeGuardado] = useState('');
  const [resultadosMensuales, setResultadosMensuales] =
  useState<Awaited<ReturnType<typeof leerResultadosMensuales>>>([]);
async function guardarBalance() {
  if (!isAdmin || !preview || guardando || guardado || loading) return;

  setGuardando(true);
  setError('');
  setMensajeGuardado('');

  try {
   const { data, error: dbError } = await supabase.rpc(
  'carwin_confirmar_balance_completo',
  {
    p_fecha: preview.periodo,
    p_cuentas: preview.cuentas,
    p_resultados: resultadosMensuales,
  }
);

    if (dbError) throw dbError;

    setGuardado(true);
    setMensajeGuardado(
      `Balance guardado correctamente. ${data} cuentas registradas.`
    ); 
    await onSaved();
  } catch (err) {
    setError(
      (err as { message?: string })?.message ||
      'No fue posible guardar el balance.'
    );
  } finally {
    setGuardando(false);
  }
}
  async function procesar() {
if (!eeff || !analisis || guardando || loading) return;
setGuardado(false);
setMensajeGuardado('');

    setLoading(true);
    setError('');
    setPreview(null);

    try {
      const [a, b] = await Promise.all([
        leerBalance(eeff),
        leerBalance(analisis),
      ]);
if (a.periodo !== b.periodo) {
  throw new Error(
    'Los archivos corresponden a períodos contables diferentes.'
  );
}
      const ordenar = (balance: Balance) =>
        JSON.stringify(
          [...balance.cuentas].sort((x, y) =>
            x.account_code.localeCompare(y.account_code)
          )
        );

      if (ordenar(a) !== ordenar(b)) {
        throw new Error(
          'Los balances contienen diferencias contables.'
        );
      }

 const resultados = (await leerResultadosMensuales(eeff))
  .filter(r => r.periodo <= `${a.periodo.slice(0, 7)}-01`);

if (!resultados.some(r =>
  r.periodo === `${a.periodo.slice(0, 7)}-01`
)) {
  throw new Error('No se encontró el resultado del mes de cierre.');
}

setResultadosMensuales(resultados);

setPreview(a);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible leer los archivos.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="cfp-panel">
      <div className="cfp-note gold">
        <FileSpreadsheet size={20} />
        <div>
          <strong>CARWIN FINANZAS PRO 2.0</strong>
          <p>
            Importación automática de balances.
            Vista previa sin guardar información.
          </p>
        </div>
      </div>

      <div className="cfp-import-grid">
        <article className="cfp-import-card">
          <Upload size={26} />
          <strong>Balance General EEFF</strong>
          <p>Estado financiero oficial del contador.</p>
          <label className="cfp-import-input">
            <input
              type="file"
              accept=".xlsx"
              disabled={loading}
              onChange={e => {
                setEeff(e.target.files?.[0] ?? null);
                setPreview(null);
                setError('');
              }}
            />
            <span>Elegir archivo Excel</span>
          </label>
          <small>{eeff?.name ?? 'Sin archivo'}</small>
        </article>

        <article className="cfp-import-card">
          <Upload size={26} />
          <strong>Balance Análisis</strong>
          <p>Detalle de cuentas del período.</p>
          <label className="cfp-import-input">
            <input
              type="file"
              accept=".xlsx"
              disabled={loading}
              onChange={e => {
                setAnalisis(e.target.files?.[0] ?? null);
                setPreview(null);
                setError('');
              }}
            />
            <span>Elegir archivo Excel</span>
          </label>
          <small>{analisis?.name ?? 'Sin archivo'}</small>
        </article>
      </div>

      <button
        className="primary-button"
        disabled={!eeff || !analisis || loading}
        onClick={() => void procesar()}
        style={{ margin: '20px 0' }}
      >
        <FileSpreadsheet size={18} />
        {loading ? 'Procesando...' : 'Analizar balances'}
      </button>

      {error && (
        <div className="cfp-note" style={{ color: '#EF4444' }}>
          <AlertTriangle size={20} />
          <strong>{error}</strong>
        </div>
      )}

      {preview && (
        <div>
          <div className="cfp-note" style={{ color: '#22C55E' }}>
            <Check size={20} />
            <strong>
              Ambos balances coinciden.
              {` ${preview.cuentas.length} cuentas detectadas.`}
            </strong>
          </div>

<h3>
  Vista previa contable — Cierre al{' '}
  {preview.periodo.split('-').reverse().join('/')}
</h3>

          <div className="overflow-x-auto">
            <table className="balance-edit-table">
              <thead>
                <tr>
                  <th>Concepto</th>
                  <th>Monto CLP</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Banco Santander', preview.banco],
                  ['Inventario vehículos', preview.inventario],
                  ['Total activos', preview.activos],
                  ['Total pasivos', preview.pasivos],
                  ['Patrimonio', preview.patrimonio],
                  ['Deuda con el socio', preview.deudaSocio],
                  ['Ingresos acumulados', preview.ingresos],
                  ['Costos y gastos acumulados', preview.gastos],
                  ['Costo de venta', preview.costoVenta],
                  ['Resultado acumulado', preview.resultado],
                  ['Total Debe', preview.debe],
                  ['Total Haber', preview.haber],
                ].map(([label, value]) => (
                  <tr key={String(label)}>
                    <td>{label}</td>
                    <td>
                      <strong>{money(Number(value))}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="cfp-note gold">
  <AlertTriangle size={18} />
  <p>
    {guardado
      ? mensajeGuardado
      : 'Balance analizado. Pendiente de guardado definitivo.'}
  </p>
</div>

{isAdmin && !guardado && (
  <button
    type="button"
    onClick={guardarBalance}
  disabled={guardando || !preview}
    style={{
      background: '#00A650',
      color: '#FFFFFF',
      padding: '16px',
      borderRadius: '10px',
      border: 'none',
      fontWeight: 700,
      fontSize: '16px',
      width: '100%',
      marginTop: '16px',
     cursor: guardando ? 'not-allowed' : 'pointer'
    }}
  >
    {guardando
      ? 'GUARDANDO BALANCE...'
      : 'CONFIRMAR Y GUARDAR BALANCE'}
  </button>
)}
        </div>
      )}
    </div>
  );
}

function EditableCell({ value, onSave, readOnly = false }: { value: number | null; onSave: (value: number) => void; readOnly?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  if (readOnly || value === null) return <strong className={value === null ? 'cfp-noinfo' : ''}>{value === null ? 'Sin información' : money(value)}</strong>;

  if (editing) {
    return <input
      className="cfp-input"
      autoFocus
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        setEditing(false);
        const parsed = asNumber(draft);
        if (!Number.isFinite(parsed) || parsed < 0) { setDraft(''); return; }
        onSave(parsed);
      }}
      onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape') { setDraft(''); setEditing(false); } }}
    />;
  }

  return <button className="cfp-editable" onClick={() => { setDraft(String(value)); setEditing(true); }}>{money(value)}</button>;
}

const cfpStyles = `
.cfp { background:#080E19; color:#E8EEF7; border-radius:16px; padding:18px; display:flex; flex-direction:column; gap:14px; font-family:inherit; }
.cfp-muted { color:#8FA3BF; }
.cfp-toolbar { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
.cfp-toolbar-left { display:flex; align-items:center; gap:10px; color:#00B0FF; }
.cfp-toolbar-left strong { display:block; font-size:15px; letter-spacing:.04em; }
.cfp-toolbar-left small { color:#8FA3BF; }
.cfp-month { display:flex; align-items:center; gap:8px; background:#141E2E; border:1px solid #26344B; border-radius:10px; padding:8px 12px; color:#8FA3BF; }
.cfp-month select { background:transparent; border:none; color:#E8EEF7; font-size:14px; outline:none; }
.cfp-month select option { background:#141E2E; }
.cfp-add-month { background:#00B0FF; color:#05080F; border:none; border-radius:10px; padding:9px 14px; font-weight:600; cursor:pointer; }
.cfp-tabs { display:grid; grid-template-columns:repeat(7,1fr); gap:8px; }
.cfp-tabs button { display:flex; flex-direction:column; align-items:center; gap:6px; padding:12px 6px; border-radius:12px; border:1px solid #26344B; background:#141E2E; color:#8FA3BF; cursor:pointer; font-size:12px; font-weight:600; transition:transform .15s ease, border-color .15s ease, color .15s ease; }
.cfp-tabs button svg { width:26px; height:26px; color:var(--tab-color); }
.cfp-tabs button:hover { transform:translateY(-2px); color:#E8EEF7; }
.cfp-tabs button.active { border-color:var(--tab-color); color:#E8EEF7; box-shadow:0 0 0 1px var(--tab-color) inset; }
.cfp-panel { display:flex; flex-direction:column; gap:14px; }
.cfp-grid-4 { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
.cfp-card { background:#141E2E; border:1px solid #26344B; border-radius:14px; padding:14px; display:flex; flex-direction:column; gap:6px; }
.cfp-card header { display:flex; align-items:center; gap:7px; font-size:12px; font-weight:600; letter-spacing:.02em; text-transform:uppercase; }
.cfp-amount { font-size:22px; font-weight:700; line-height:1.2; }
.cfp-amount.neg { color:#FF6B6B; }
.cfp-card small { color:#8FA3BF; font-size:11.5px; line-height:1.4; }
.cfp-noinfo { color:#8FA3BF; font-style:italic; font-size:14px; font-weight:500; }
.cfp-note { display:flex; align-items:flex-start; gap:9px; background:#141E2E; border:1px solid #F97316; border-radius:12px; padding:12px; color:#FDBA74; font-size:13px; line-height:1.45; }
.cfp-note.gold { border-color:#D4AF37; color:#EAD48A; flex-direction:row; }
.cfp-note.gold strong { color:#EAD48A; }
.cfp-note p { margin:2px 0 0; }
.cfp-charts { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.cfp-chart-card { background:#141E2E; border:1px solid #26344B; border-radius:14px; padding:14px; display:flex; flex-direction:column; gap:10px; }
.cfp-chart-card h4 { margin:0; display:flex; align-items:center; gap:8px; font-size:13.5px; color:#E8EEF7; }
.cfp-bar-row { display:flex; flex-direction:column; gap:4px; }
.cfp-bar-head { display:flex; justify-content:space-between; font-size:12.5px; }
.cfp-bar-head strong { font-weight:600; }
.cfp-bar-track { height:8px; border-radius:99px; background:#0B1420; overflow:hidden; }
.cfp-bar-track i { display:block; height:100%; border-radius:99px; transition:width .4s ease; }
.cfp-bar-row small { color:#8FA3BF; font-size:11px; }
.cfp-balance-totals { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }
.cfp-balance-totals > div { background:#141E2E; border:1px solid #26344B; border-radius:14px; padding:12px 14px; display:flex; flex-direction:column; }
.cfp-balance-totals small { color:#8FA3BF; text-transform:uppercase; font-size:11px; letter-spacing:.05em; }
.cfp-balance-totals strong { font-size:20px; }
.cfp-group { background:#141E2E; border:1px solid #26344B; border-radius:14px; overflow:hidden; }
.cfp-group-head { width:100%; display:flex; justify-content:space-between; align-items:center; padding:13px 15px; background:transparent; border:none; color:#E8EEF7; cursor:pointer; font-size:14px; }
.cfp-group-head span { display:flex; align-items:center; gap:7px; font-weight:700; text-transform:uppercase; font-size:12.5px; letter-spacing:.04em; }
.cfp-group-head svg { transition:transform .2s ease; }
.cfp-group-head svg.collapsed { transform:rotate(-90deg); }
.cfp-accounts { list-style:none; margin:0; padding:0 15px 13px; max-height:260px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; }
.cfp-accounts li { display:flex; justify-content:space-between; gap:10px; font-size:13px; padding:7px 10px; background:#0B1420; border-radius:9px; }
.cfp-accounts code { color:#00B0FF; font-size:11.5px; margin-right:6px; }
.cfp-pad { padding:0 15px 13px; margin:0; }
.cfp-footnote { font-size:11.5px; margin:0; }
.cfp-metric-edit { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
.cfp-metric-edit > * { display:flex; flex-direction:column; }
.cfp-metric-labels { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
.cfp-metric-labels div { display:flex; flex-direction:column; }
.cfp-metric-labels strong { font-size:12px; }
.cfp-metric-labels small { color:#8FA3BF; font-size:11px; }
.cfp-editable { background:transparent; border:none; color:#E8EEF7; font-size:17px; font-weight:700; cursor:pointer; text-align:left; padding:0; }
.cfp-editable:hover { color:#00B0FF; }
.cfp-input { background:#0B1420; border:1px solid #00B0FF; border-radius:8px; color:#E8EEF7; padding:5px 8px; font-size:14px; width:100%; outline:none; }
.cfp-table-wrap { overflow-x:auto; }
.cfp-table { width:100%; border-collapse:collapse; font-size:12.5px; }
.cfp-table th { text-align:left; color:#8FA3BF; font-weight:600; padding:7px 9px; border-bottom:1px solid #26344B; white-space:nowrap; }
.cfp-table td { padding:5px 9px; border-bottom:1px solid #1B2739; white-space:nowrap; }
.cfp-pending-group { display:flex; flex-direction:column; gap:8px; }
.cfp-pending-group h4 { margin:0; display:flex; align-items:center; gap:8px; font-size:13px; text-transform:uppercase; letter-spacing:.03em; }
.cfp-pending-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
.cfp-pending-card { background:#141E2E; border:1px solid #26344B; border-radius:12px; padding:12px; display:flex; flex-direction:column; gap:8px; }
.cfp-pending-card.done { opacity:.55; }
.cfp-pending-card header { display:flex; align-items:flex-start; gap:8px; }
.cfp-pending-card strong { font-size:13px; line-height:1.35; }
.cfp-pending-card p { margin:0; color:#8FA3BF; font-size:12px; line-height:1.4; }
.cfp-pending-card footer { display:flex; justify-content:space-between; align-items:center; gap:8px; }
.cfp-pending-card footer code { color:#8FA3BF; font-size:11px; }
.cfp-check { width:20px; height:20px; border-radius:6px; border:1.5px solid #26344B; background:transparent; color:#22C55E; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0; }
.cfp-import-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.cfp-import-card { background:#141E2E; border:1px dashed #D4AF37; border-radius:14px; padding:18px; display:flex; flex-direction:column; gap:8px; align-items:flex-start; color:#EAD48A; }
.cfp-import-card strong { color:#E8EEF7; font-size:15px; }
.cfp-import-card p { margin:0; color:#8FA3BF; font-size:12.5px; line-height:1.45; }
.cfp-import-input { cursor:pointer; background:#D4AF37; color:#05080F; font-weight:700; border-radius:10px; padding:9px 14px; font-size:13px; }
.cfp-import-input input { display:none; }
.cfp-import-status { display:flex; align-items:center; gap:6px; color:#FACC15; font-size:12px; margin:0; }
.cfp-toast { position:fixed; bottom:22px; left:50%; transform:translateX(-50%); display:flex; align-items:center; gap:8px; padding:11px 18px; border-radius:12px; font-size:13.5px; font-weight:600; z-index:60; box-shadow:0 8px 24px rgba(0,0,0,.45); }
.cfp-toast.ok { background:#123B27; color:#4ADE80; border:1px solid #22C55E; }
.cfp-toast.error { background:#3B1212; color:#FF6B6B; border:1px solid #EF4444; }
@media (max-width: 960px) {
  .cfp-grid-4, .cfp-metric-edit, .cfp-metric-labels, .cfp-pending-grid { grid-template-columns:repeat(2,1fr); }
  .cfp-tabs { grid-template-columns:repeat(3,1fr); }
  .cfp-charts, .cfp-import-grid { grid-template-columns:1fr; }
}
@media (max-width: 560px) {
  .cfp { padding:12px; }
  .cfp-grid-4, .cfp-metric-edit, .cfp-metric-labels, .cfp-pending-grid, .cfp-balance-totals { grid-template-columns:1fr; }
  .cfp-tabs { grid-template-columns:repeat(2,1fr); }
  .cfp-amount { font-size:19px; }
}
`;
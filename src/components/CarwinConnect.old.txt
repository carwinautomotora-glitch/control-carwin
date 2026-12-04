import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { money } from '@/lib/format';
import {
  CarFront, RefreshCw, CheckCircle2, XCircle, AlertTriangle, Globe,
  Search, ArrowUpDown, Copy, ExternalLink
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
  plate: string;
  model: string;
  price: number;
  status: string;
}

type MatchKind = 'ok' | 'price' | 'only_control' | 'only_web' | 'invalid';

interface MatchRow {
  key?: string;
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
  vehicles: { id: string; plate: string; model: string; sale_price: number; status: 'active' | 'sold' | 'removed' }[];
  sales: { vehicle_id: string; real_sale_price: number; status: 'completed' | 'cancelled' }[];
};

const normalizePlate = (value: string) => (value ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

const pct = (value: number) => `${(Math.round(value * 10) / 10).toLocaleString('es-CL')}%`;
const signMoney = (value: number) => `${value < 0 ? '-' : value > 0 ? '+' : ''}${money(Math.abs(value))}`;

const matchLabel = (r: MatchRow) => {
  if (!r.plate) return 'Sin patente';
  if (r.duplicated) return 'Patente duplicada';
  if (r.match === 'invalid') return 'Precio no válido';
  if (r.controlStatus === 'sold') return 'Vendido publicado';
  if (r.controlStatus === 'removed') return 'Retirado publicado';
  if (r.match === 'ok') return 'Coincide';
  if (r.match === 'price') return 'Precio distinto';
  if (r.match === 'only_control') return 'Pendiente publicar';
  return 'Solo WEB';
};
const matchColor = (r: MatchRow) => (r.duplicated || r.match === 'only_web' ? '#c5aaff' : r.match === 'ok' ? '#53efb2' : r.match === 'price' ? '#ffd45e' : '#ffb000');

export default function CarwinConnect({ vehicles, sales }: Props) {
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
  const [selected, setSelected] = useState<Set<string>>(new Set());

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
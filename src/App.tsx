import CentroOperaciones from './components/CentroOperaciones';
import CarwinConnect from './components/CarwinConnect';
import CrmPro from './components/CrmPro';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  BarChart3,
  CalendarDays,
  CarFront,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clipboard,
  Clock3,
  Copy,
  Image as ImageIcon,
  LayoutDashboard,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Settings2,
  Trash2,
  TrendingUp,
  Wallet,
  CreditCard,
  Eye,
  FileText,
  FileSignature,
  Calculator,
  Landmark,
  ArrowRightLeft,
  Info,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatPercent, money } from '@/lib/format';
import { SimuladorCuotas } from '@/components/SimuladorCuotas';
import { BalanceResumen } from '@/components/BalanceResumen';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const TODAY = new Date();

const todayChile = () =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
const DEFAULT_DAILY_STAY_COST = 3900;
const DEFAULT_UF_VALUE = 47890;
const ADDRESS_TEXT = 'Av. Vitacura 4607 Nivel -3 N°22\nCentro Comercial Paseo el Tamarugo';

type VehicleType = 'own' | 'physical_consignment' | 'virtual_consignment';
type MaintenanceType = 'brand' | 'private' | 'none';
type ExpenseType = 'wash' | 'extra';
type ExpenseAllocation = 'carwin' | 'customer' | 'shared';
type PaymentMethod = 'cash' | 'bank_draft' | 'bank_transfer' | 'card' | 'trade_in';
type View = 'dashboard' | 'inventory' | 'expenses' | 'calculators' | 'simulador' | 'reports' | 'sales' | 'finance' | 'connect' | 'crm';

interface Vehicle {
  photo_path?: string | null;
  id: string;
  model: string;
  plate: string;
  kilometers: number;
  owners_count: number;
  color: string;
  vehicle_type: VehicleType;
  purchase_price: number;
  sale_price: number;
  agreed_price: number;
  has_both_keys: boolean;
  maintenance_type: MaintenanceType;
  permit_expiry: string | null;
  soap_expiry: string | null;
  inspection_expiry: string | null;
  entered_at: string;
  status: 'active' | 'sold' | 'removed';
}

interface VehicleExpense {
  id: string;
  vehicle_id: string;
  expense_type: ExpenseType;
  description: string;
  amount: number;
  expense_date: string;
  allocation: ExpenseAllocation;

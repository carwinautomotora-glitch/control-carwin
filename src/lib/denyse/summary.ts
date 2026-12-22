import type { analyzeStock } from './stock.ts';
import type { analyzeCRM } from './crm.ts';
import type { analyzeSales } from './sales.ts';

type Stock = ReturnType<typeof analyzeStock>;
type CRM = ReturnType<typeof analyzeCRM>;
type Sales = ReturnType<typeof analyzeSales>;

interface ManagementAlert {
  title: string;
  detail: string;
  priority: 'critical' | 'high' | 'normal';
  color: string;
}

export function analyzeSummary(
  stock: Stock | null,
  crm: CRM | null,
  sales: Sales | null
) {
  const alerts: ManagementAlert[] = [];

  if (stock && stock.over90 > 0) {
    alerts.push({
      title: 'Stock critico',
      detail: `${stock.over90} vehiculos superan los 90 dias. Revisar estrategia comercial.`,
      priority: 'critical',
      color: '#FF4455'
    });
  }

  if (crm && crm.overdue.length > 0) {
    alerts.push({
      title: 'Seguimientos vencidos',
      detail: `${crm.overdue.length} clientes requieren seguimiento inmediato.`,
      priority: 'critical',
      color: '#FF4455'
    });
  }

  if (sales && sales.pendingPayments > 0) {
    alerts.push({
      title: 'Cobranza pendiente',
      detail: `$${sales.pendingPayments.toLocaleString('es-CL')} pendientes de cobro en ventas del mes.`,
      priority: 'high',
      color: '#D6AD54'
    });
  }

  if (crm && crm.highPriority.length > 0) {
    alerts.push({
      title: 'Clientes prioritarios',
      detail: `${crm.highPriority.length} oportunidades de alta prioridad.`,
      priority: 'high',
      color: '#FF008C'
    });
  }

  if (stock && stock.over60 > stock.over90) {
    alerts.push({
      title: 'Rotacion de inventario',
      detail: `${stock.over60 - stock.over90} vehiculos entre 61 y 90 dias.`,
      priority: 'high',
      color: '#FF6500'
    });
  }

  if (crm && crm.newLeads.length > 0) {
    alerts.push({
      title: 'Nuevas oportunidades',
      detail: `${crm.newLeads.length} clientes nuevos en el CRM.`,
      priority: 'normal',
      color: '#0055FF'
    });
  }

  if (crm && crm.withoutFollowUp.length > 0) {
    alerts.push({
      title: 'Planificar seguimientos',
      detail: `${crm.withoutFollowUp.length} clientes activos sin seguimiento programado.`,
      priority: 'normal',
      color: '#0055FF'
    });
  }

  if (stock && stock.invalidDates > 0) {
    alerts.push({
      title: 'Revisar fechas de ingreso',
      detail: `${stock.invalidDates} vehiculos con fechas no validas.`,
      priority: 'high',
      color: '#D6AD54'
    });
  }

  const order = {
    critical: 0,
    high: 1,
    normal: 2
  };

  alerts.sort(
    (a, b) => order[a.priority] - order[b.priority]
  );

  const critical = alerts.filter(
    a => a.priority === 'critical'
  ).length;

  const high = alerts.filter(
    a => a.priority === 'high'
  ).length;

  const complete = stock !== null &&
    crm !== null &&
    sales !== null;

  const status = critical > 0
    ? 'Atencion inmediata'
    : high > 0
      ? 'Requiere gestion'
      : !complete
        ? 'Informacion parcial'
        : alerts.length > 0
          ? 'Seguimiento comercial'
          : 'Sin alertas detectadas';

  const statusColor = critical > 0
    ? '#FF4455'
    : high > 0
      ? '#D6AD54'
      : !complete
        ? '#B4BCC8'
        : '#00C853';

  return {
    complete,
    status,
    statusColor,
    critical,
    high,
    alerts,
    totalStock: stock?.total ?? null,
    stayCost: stock?.totalStayCost ?? null,
    activeClients: crm?.active ?? null,
    monthlySales: sales?.count ?? null,
    monthlyRevenue: sales?.totalSales ?? null,
    pendingPayments: sales?.pendingPayments ?? null
  };
}
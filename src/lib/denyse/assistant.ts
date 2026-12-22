import type { analyzeStock } from './stock.ts';
import type { analyzeCRM } from './crm.ts';
import type { analyzeSales } from './sales.ts';
import type { analyzeSummary } from './summary.ts';

type Context = {
  stock: ReturnType<typeof analyzeStock> | null;
  crm: ReturnType<typeof analyzeCRM> | null;
  sales: ReturnType<typeof analyzeSales> | null;
  summary: ReturnType<typeof analyzeSummary>;
};

const money = (value: number) =>
  '$' + value.toLocaleString('es-CL');

export function askDenyse(question: string, context: Context): string {
  const q = question.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  const { stock, crm, sales, summary } = context;

  if (!q) return 'Escríbeme una consulta comercial.';

  if (/prioridad|priorizar|recomienda|recomendacion|que hago|que hacer|resumen|gerencial/.test(q)) {
    return `Estado comercial: ${summary.status}.
Alertas críticas: ${summary.critical}.
Alertas importantes: ${summary.high}.
${!summary.complete ? 'Atención: dispongo de información parcial.' : ''}
${stock && stock.over90 > 0 ? 'Recomiendo revisar primero los vehículos con más de 90 días.' : ''}
${crm && crm.overdue.length > 0 ? 'También debemos atender los seguimientos vencidos.' : ''}`;
  }

  if (/estadia|permanencia|costo de stock/.test(q)) {
    if (!stock) return 'No tengo disponible la información de stock.';
    return `La estadía acumulada estimada es de ${money(stock.totalStayCost)} para nuestro inventario físico.${stock.invalidDates ? ' Existen fechas pendientes de revisión.' : ''}`;
  }

  if (/seguimiento|vencido|contactar/.test(q)) {
    if (!crm) return 'No tengo disponible la información del CRM.';
    return `Tenemos ${crm.dueToday.length} seguimientos para hoy, ${crm.overdue.length} vencidos y ${crm.withoutFollowUp.length} clientes sin seguimiento programado.`;
  }

  if (/cliente|lead|prospecto/.test(q)) {
    if (!crm) return 'No tengo disponible la información del CRM.';
    return `Tenemos ${crm.newLeads.length} clientes en estado nuevo, ${crm.active} oportunidades activas y ${crm.highPriority.length} de prioridad alta.`;
  }

  if (/pago|cobrar|cobranza|saldo/.test(q)) {
    if (summary.pendingPayments === null)
      return 'No tengo disponible la información de pagos.';
    return `El saldo pendiente informado es de ${money(summary.pendingPayments)}.`;
  }

  if (/venta|vendido|facturacion/.test(q)) {
    if (!sales) return 'No tengo disponible la información de ventas.';
    return `Este mes hemos vendido ${sales.count} vehículos, por un total de ${money(sales.totalSales)}.`;
  }

  if (/stock|inventario|vehiculo|auto|critico/.test(q)) {
    if (!stock) return 'No tengo disponible la información de stock.';
    const critical = stock.rows
      .filter(v => (v.days ?? 0) > 90)
      .slice(0, 5)
      .map(v => `${v.model} (${v.plate}): ${v.days} días`)
      .join('\n');

    return `Tenemos ${stock.total} vehículos activos: ${stock.physical} físicos y ${stock.virtual} virtuales.
${stock.over90} superan los 90 días.
${critical ? '\nVehículos críticos:\n' + critical : ''}`;
  }

  if (/^(hola|buenos dias|buenas tardes|buenas noches)/.test(q)) {
    return '¡Hola, equipo CARWIN! Estoy lista para trabajar. Pregúntame por nuestras ventas, clientes, stock o prioridades comerciales.';
  }

  return 'Todavía no puedo interpretar esa consulta. Puedes preguntarme por stock, estadía, clientes, seguimientos, ventas, pagos o prioridades comerciales.';
}
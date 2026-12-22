import type { analyzeStock } from './stock.ts';

type StockAnalysis = ReturnType<typeof analyzeStock>;

export function getStockRecommendations(
  stock: StockAnalysis
) {
  return stock.rows
    .filter(v => v.days === null || v.days > 30)
    .map(v => {
      let recommendation: string;
      let color: string;

      if (v.days === null) {
        color = '#B4BCC8';
        recommendation =
          'Verificar la fecha de ingreso del vehiculo.';
      } else if (v.days > 90) {
        color = '#FF4455';
        recommendation = v.physical
          ? 'Revisar precio de mercado y evaluar una estrategia de salida para reducir el costo de estadia.'
          : 'Revisar precio y condiciones comerciales con el propietario.';
      } else if (v.days > 60) {
        color = '#FF9500';
        recommendation =
          'Revisar precio, fotografias y exposicion en portales.';
      } else {
        color = '#438DFF';
        recommendation =
          'Reforzar promocion y seguimiento comercial.';
      }

      return {
        id: v.id,
        model: v.model,
        plate: v.plate,
        days: v.days,
        priority: v.priority,
        physical: v.physical,
        stayCost: v.stayCost,
        color,
        recommendation
      };
    });
}
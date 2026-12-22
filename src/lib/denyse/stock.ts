export interface DenyseVehicle {
  id: string;
  model: string;
  plate: string;
  entered_at: string;
  vehicle_type: 'own' | 'physical_consignment' | 'virtual_consignment';
  status: 'active' | 'sold' | 'removed' | 'reserved';
}

export function analyzeStock(
  vehicles: DenyseVehicle[],
  dailyStayCost: number
) {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());

  const end = Date.parse(`${today}T00:00:00Z`);

  const rows = vehicles
    .filter(v => v.status === 'active')
    .map(v => {
      const start = Date.parse(
        `${v.entered_at.slice(0, 10)}T00:00:00Z`
      );

      const days = Number.isFinite(start) &&
        Number.isFinite(end) && start <= end
        ? Math.max(1, Math.round(
            (end - start) / 86400000
          ) + 1)
        : null;

      const physical =
        v.vehicle_type === 'own' ||
        v.vehicle_type === 'physical_consignment';

      const stayCost = days === null
        ? null
        : physical ? days * dailyStayCost : 0;

      const priority =
        days === null ? 'Revisar fecha' :
        days > 90 ? 'Critica' :
        days > 60 ? 'Alta' :
        days > 30 ? 'Media' : 'Normal';

      return {
        ...v,
        days,
        physical,
        stayCost,
        priority
      };
    })
    .sort((a, b) =>
      (b.days ?? -1) - (a.days ?? -1)
    );

  return {
    total: rows.length,
    physical: rows.filter(v => v.physical).length,
    virtual: rows.filter(v => !v.physical).length,

    over30: rows.filter(v => (v.days ?? 0) > 30).length,
    over60: rows.filter(v => (v.days ?? 0) > 60).length,
    over90: rows.filter(v => (v.days ?? 0) > 90).length,

    invalidDates: rows.filter(v => v.days === null).length,

    totalStayCost: rows.reduce(
      (sum, v) => sum + (v.stayCost ?? 0), 0
    ),

    rows
  };
}

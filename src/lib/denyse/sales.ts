export interface DenyseSale {
  id: string;
  vehicle_id: string;
  sold_at: string;
  status: string;
  real_sale_price: number;
  transfer_mode?: string | null;
  transfer_cost?: number | null;
}

export interface DenysePayment {
  sale_id: string;
  amount: number;
  verified: boolean;
}

export function analyzeSales(
  sales: DenyseSale[],
  payments: DenysePayment[],
  now: Date = new Date()
) {
  const monthKey = (date: Date) =>
    new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'America/Santiago',
      year: 'numeric',
      month: '2-digit'
    }).format(date);

  const currentMonth = monthKey(now);

  const previousDate = new Date(
    `${currentMonth}-01T12:00:00Z`
  );

  previousDate.setUTCMonth(
    previousDate.getUTCMonth() - 1
  );

  const previousMonth = monthKey(previousDate);

  const valid = sales.filter(
    s => s.status === 'completed'
  );

  const current = valid.filter(
    s => s.sold_at.startsWith(currentMonth)
  );

  const previous = valid.filter(
    s => s.sold_at.startsWith(previousMonth)
  );

  const totalSales = current.reduce(
    (sum, s) => sum + Number(s.real_sale_price), 0
  );

  const previousTotal = previous.reduce(
    (sum, s) => sum + Number(s.real_sale_price), 0
  );

  const rows = current.map(s => {
    const due = Number(s.real_sale_price) +
      (s.transfer_mode === 'separate'
        ? Number(s.transfer_cost ?? 0)
        : 0);

    const received = payments
      .filter(p => p.sale_id === s.id && p.verified)
      .reduce((sum, p) => sum + Number(p.amount), 0);

    return {
      id: s.id,
      due,
      received,
      pending: Math.max(0, due - received)
    };
  });

  return {
    currentMonth,
    previousMonth,

    count: current.length,
    previousCount: previous.length,

    totalSales,
    previousTotal,

    averagePrice: current.length
      ? Math.round(totalSales / current.length)
      : 0,

    totalDue: rows.reduce(
      (sum, r) => sum + r.due, 0
    ),

    verifiedPayments: rows.reduce(
      (sum, r) => sum + r.received, 0
    ),

    pendingPayments: rows.reduce(
      (sum, r) => sum + r.pending, 0
    ),

    pendingOperations: rows.filter(
      r => r.pending > 0
    ).length,

    salesVariation: previousTotal > 0
      ? ((totalSales - previousTotal) /
          previousTotal) * 100
      : null,

    countVariation: current.length - previous.length
  };
}
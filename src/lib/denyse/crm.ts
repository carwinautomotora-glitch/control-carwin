export interface DenyseLead {
  id: string;
  name: string;
  origin_id: string;
  interest: string | null;
  status: string;
  priority: string;
  assigned_to: string | null;
  next_follow_up: string | null;
  created_at: string;
}

export function analyzeCRM(
  leads: DenyseLead[],
  now: Date = new Date()
) {
  const dayKey = (date: Date) =>
    new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'America/Santiago',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);

  const today = dayKey(now);

  const active = leads.filter(
    l => !['ganado', 'perdido'].includes(l.status)
  );

  const newLeads = active.filter(
    l => l.status === 'nuevo'
  );

  const highPriority = active.filter(
    l => l.priority === 'alta'
  );

  const overdue = active.filter(l => {
    if (!l.next_follow_up) return false;

    const time = Date.parse(l.next_follow_up);

    return Number.isFinite(time) &&
      time <= now.getTime();
  });

  const dueToday = active.filter(l => {
    if (!l.next_follow_up) return false;

    const date = new Date(l.next_follow_up);

    return Number.isFinite(date.getTime()) &&
      dayKey(date) === today;
  });

  const withoutFollowUp = active.filter(
    l => !l.next_follow_up
  );

  const origins = new Map<string, number>();

  leads.forEach(l => {
    origins.set(
      l.origin_id,
      (origins.get(l.origin_id) ?? 0) + 1
    );
  });

  return {
    total: leads.length,
    active: active.length,
    newLeads,
    highPriority,
    overdue,
    dueToday,
    withoutFollowUp,

    won: leads.filter(
      l => l.status === 'ganado'
    ).length,

    lost: leads.filter(
      l => l.status === 'perdido'
    ).length,

    origins: Array.from(
      origins,
      ([origin, total]) => ({ origin, total })
    ).sort((a, b) => b.total - a.total)
  };
}
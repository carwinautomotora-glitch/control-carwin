import { supabase } from '../supabase';
import type { DenyseLead } from './crm';

export async function loadDenyseCRM(): Promise<DenyseLead[]> {
  const { data: auth, error: authError } =
    await supabase.auth.getUser();

  if (authError || !auth.user) {
    throw new Error(
      'No existe una sesion autorizada.'
    );
  }

  const leads: DenyseLead[] = [];
  const pageSize = 500;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('carwin_crm_leads')
      .select(`
        id,
        name,
        origin_id,
        interest,
        status,
        priority,
        assigned_to,
        next_follow_up,
        created_at
      `)
      .order('created_at', { ascending: false })
      .order('id')
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(
        'No fue posible consultar el CRM.'
      );
    }

    const page = data ?? [];

    leads.push(...page);

    if (page.length < pageSize) {
      break;
    }
  }

  return leads;
}
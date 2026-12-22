import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const configured = Boolean(url && key);
export const supabase = configured ? createClient(url, key) : null;

/**
 * Lädt alle Zeilen einer Tabelle (Supabase liefert pro Anfrage max. 1000 Zeilen,
 * deshalb wird seitenweise nachgeladen).
 */
export async function fetchAll(table, orders = []) {
  const pageSize = 1000;
  const all = [];
  let from = 0;
  for (;;) {
    let query = supabase.from(table).select('*');
    for (const o of orders) query = query.order(o.col, { ascending: o.asc !== false });
    const { data, error } = await query.range(from, from + pageSize - 1);
    if (error) throw error;
    all.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }
  return all;
}

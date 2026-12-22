import { useCallback, useEffect, useState } from 'react';
import { fetchAll } from '../lib/supabase.js';

/** Lädt eine komplette Tabelle (öffentlich lesbar) und bietet reload() / setRows(). */
export function useTable(table, orders = []) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const ordersKey = JSON.stringify(orders);

  const reload = useCallback(async () => {
    try {
      setRows(await fetchAll(table, JSON.parse(ordersKey)));
      setError(null);
    } catch (e) {
      setError(e.message || 'Daten konnten nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  }, [table, ordersKey]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { rows, setRows, loading, error, reload };
}

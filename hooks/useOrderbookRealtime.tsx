// hooks/useOrderbookRealtime.ts
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export type Level = { price: number; quantity: number };

export type OrderbookSnapshot = {
  bids: Level[];
  asks: Level[];
  last_trade_price: number;
  updated_at: string;
};

type Row = {
  side: 'bid' | 'ask';
  price: number | string;
  quantity: number | string;
  last_trade_price: number | string;
  updated_at: string;
  snapshot_id: number;
};

// Builds a sorted OrderbookSnapshot from all rows belonging to ONE snapshot_id
function applySnapshotRows(rows: Row[]): OrderbookSnapshot {
  const bids = rows
    .filter((r) => r.side === 'bid')
    .map((r) => ({ price: Number(r.price), quantity: Number(r.quantity) }))
    .sort((a, b) => b.price - a.price);

  const asks = rows
    .filter((r) => r.side === 'ask')
    .map((r) => ({ price: Number(r.price), quantity: Number(r.quantity) }))
    .sort((a, b) => a.price - b.price);

  const last = rows[rows.length - 1];

  return {
    bids,
    asks,
    last_trade_price: Number(last.last_trade_price),
    updated_at: last.updated_at,
  };
}

export function useOrderbookRealtime() {
  const [snapshot, setSnapshot] = useState<OrderbookSnapshot>({
    bids: [],
    asks: [],
    last_trade_price: 0,
    updated_at: '',
  });
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    const fetchLatestSnapshot = async () => {
      const { data: latest } = await supabase
        .from('orderbook_snapshots')
        .select('snapshot_id')
        .order('snapshot_id', { ascending: false })
        .limit(1)
        .single();

      if (!latest) return;

      const { data: rows } = await supabase
        .from('orderbook_snapshots')
        .select('*')
        .eq('snapshot_id', latest.snapshot_id);

      if (rows && rows.length > 0) {
        setSnapshot(applySnapshotRows(rows as Row[]));
        console.log('Fetched latest snapshot', latest.snapshot_id);
      }
    };

    fetchLatestSnapshot();

    // Instead of appending individual INSERT rows, just refetch
    // the latest snapshot whenever a new row comes in. Since your
    // publisher writes ~1x/sec, this is cheap and always correct.
    const channel = supabase
      .channel('orderbook-live')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orderbook_snapshots',
        },
        () => {
          fetchLatestSnapshot();
        }
      )
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { snapshot, connected };
}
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

export function useOrderbookRealtime() {
  // Initialize with empty arrays so we can safely append to them over time
  const [snapshot, setSnapshot] = useState<OrderbookSnapshot>({
    bids: [],
    asks: [],
    last_trade_price: 0,
    updated_at: ''
  });
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    // 1. Fetch ALL historical rows from the database, not just the latest snapshot
    const fetchInitialData = async () => {
      const { data: rows } = await supabase
        .from('orderbook_snapshots')
        .select('*');

      if (rows && rows.length > 0) {
        const bids = rows.filter((r) => r.side === 'bid').map((r) => ({ price: Number(r.price), quantity: Number(r.quantity) }));
        const asks = rows.filter((r) => r.side === 'ask').map((r) => ({ price: Number(r.price), quantity: Number(r.quantity) }));
        
        bids.sort((a, b) => b.price - a.price);
        asks.sort((a, b) => a.price - b.price);

        setSnapshot({
          bids,
          asks,
          last_trade_price: Number(rows[rows.length - 1].last_trade_price),
          updated_at: rows[rows.length - 1].updated_at,
        });
      }
    };

    fetchInitialData();

    // 2. Listen to new row INSERTs and APPEND them to the existing state arrays
    const channel = supabase
      .channel('orderbook-live')
      .on(
        'postgres_changes',
        {
          event: 'INSERT', 
          schema: 'public',
          table: 'orderbook_snapshots',
        },
        (payload) => {
          const newRow = payload.new;
          const newLevel = { price: Number(newRow.price), quantity: Number(newRow.quantity) };

          setSnapshot((prev) => {
            // Add the new row to the existing list instead of replacing it
            const updatedBids = newRow.side === 'bid' ? [...prev.bids, newLevel] : prev.bids;
            const updatedAsks = newRow.side === 'ask' ? [...prev.asks, newLevel] : prev.asks;

            return {
              bids: updatedBids.sort((a, b) => b.price - a.price),
              asks: updatedAsks.sort((a, b) => a.price - b.price),
              last_trade_price: Number(newRow.last_trade_price),
              updated_at: newRow.updated_at
            };
          });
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
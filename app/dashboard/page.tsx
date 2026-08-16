// app/dashboard/page.tsx
//
// Renders the live orderbook. This is a Client Component ('use client')
// because it needs the WebSocket subscription and local state from the hook
// — Server Components can't hold a live connection like that, they only
// render once per request.

'use client';

import { useOrderbookRealtime } from '@/hooks/useOrderbookRealtime';

export default function DashboardPage() {
  const { snapshot, connected } = useOrderbookRealtime();

  if (!snapshot) {
    return <div className="p-8 text-gray-400">Waiting for first snapshot...</div>;
  }

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-semibold">Live Orderbook</h1>
        <span className={`text-sm ${connected ? 'text-green-500' : 'text-red-500'}`}>
          {connected ? '● live' : '○ reconnecting...'}
        </span>
      </div>

      <div className="mb-4 text-sm text-gray-400">
        Last trade: {snapshot.last_trade_price.toFixed(2)} · updated{' '}
        {new Date(snapshot.updated_at).toLocaleTimeString()}
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <h2 className="text-green-500 font-medium mb-2">Bids</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 text-left">
                <th>Price</th>
                <th>Qty</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.bids.map((lvl, i) => (
                <tr key={i}>
                  <td className="text-green-400">{lvl.price.toFixed(2)}</td>
                  <td>{lvl.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h2 className="text-red-500 font-medium mb-2">Asks</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 text-left">
                <th>Price</th>
                <th>Qty</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.asks.map((lvl, i) => (
                <tr key={i}>
                  <td className="text-red-400">{lvl.price.toFixed(2)}</td>
                  <td>{lvl.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

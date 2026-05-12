import { useQuery } from '@tanstack/react-query';

import { getHealth } from '../api/client.js';

export function HomePage() {
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth });

  return (
    <section className="stack">
      <div className="panel">
        <h1>Welcome back</h1>
        <p className="lede">
          Browse the catalog, stage a cart locally, then check out against the in-memory API. Try
          discount codes <code>WELCOME10</code> or <code>VIP15</code> at checkout.
        </p>
      </div>

      <div className="panel">
        <h2>API status</h2>
        {health.isLoading ? <p>Checking `/v1/health`…</p> : null}
        {health.isError ? (
          <p className="text-error">
            Could not reach the API. Start the backend (`npm run dev -w backend`) and refresh.
          </p>
        ) : null}
        {health.isSuccess ? (
          <dl className="kv">
            <div>
              <dt>Status</dt>
              <dd>{health.data.status}</dd>
            </div>
            <div>
              <dt>Environment</dt>
              <dd>{health.data.env}</dd>
            </div>
            <div>
              <dt>Uptime (seconds)</dt>
              <dd>{health.data.uptimeSeconds}</dd>
            </div>
            <div>
              <dt>Memory store keys</dt>
              <dd>{health.data.storeKeys}</dd>
            </div>
          </dl>
        ) : null}
      </div>
    </section>
  );
}

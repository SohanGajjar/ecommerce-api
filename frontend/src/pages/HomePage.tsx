import { useQuery } from '@tanstack/react-query';

import { getHealth } from '../api/client.js';

export function HomePage() {
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth });

  return (
    <section className="stack">
      <div className="panel">
        <h1>Hi</h1>
        <p className="lede">
          Shop → cart (localStorage) → checkout. Try <code>WELCOME10</code> or <code>VIP15</code> if you
          want a discount.
        </p>
      </div>

      <div className="panel">
        <h2>API</h2>
        {health.isLoading ? <p>Pinging /v1/health…</p> : null}
        {health.isError ? (
          <p className="text-error">
            API didn&apos;t answer — is <code>npm run dev</code> running from the repo root?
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

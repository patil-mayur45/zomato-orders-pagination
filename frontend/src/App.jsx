import { useEffect, useState } from "react";

// Set VITE_API_URL in Vercel to your Render backend URL (no trailing slash).
const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/$/, "");
const PAGE_SIZES = [4, 5, 10, 20];

const statusClass = (s) => s.toLowerCase().replace(/\s+/g, "-");

export default function App() {
  const [limit, setLimit] = useState(10);
  const [offset, setOffset] = useState(0);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${API_URL}/api/orders?limit=${limit}&offset=${offset}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Server responded with ${res.status}`);
        setOrders(await res.json());
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message || "Failed to load orders");
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [limit, offset]);

  const page = Math.floor(offset / limit) + 1;
  // The API returns a plain array (no total count), so a short page means we reached the end.
  const hasNext = orders.length === limit;

  const changeLimit = (e) => {
    setLimit(Number(e.target.value));
    setOffset(0);
  };

  return (
    <div className="app">
      <header className="header">
        <h1>🍽️ Zomato Orders</h1>
        <p>Paginated with MySQL <code>LIMIT</code> &amp; <code>OFFSET</code></p>
      </header>

      <section className="controls">
        <label>
          Rows per page
          <select value={limit} onChange={changeLimit}>
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <span className="query">
          GET /api/orders?limit={limit}&amp;offset={offset}
        </span>
      </section>

      {error && <div className="error">⚠️ {error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Customer</th>
              <th>Restaurant</th>
              <th>Item</th>
              <th>Qty</th>
              <th>Price (₹)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan="7" className="center">Loading…</td></tr>
            )}
            {!loading && !error && orders.length === 0 && (
              <tr><td colSpan="7" className="center">No orders on this page.</td></tr>
            )}
            {!loading &&
              orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  <td>{o.customer_name}</td>
                  <td>{o.restaurant_name}</td>
                  <td>{o.item}</td>
                  <td>{o.quantity}</td>
                  <td>{Number(o.price).toFixed(2)}</td>
                  <td><span className={`badge ${statusClass(o.status)}`}>{o.status}</span></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <footer className="pager">
        <button onClick={() => setOffset(0)} disabled={offset === 0 || loading}>⏮ First</button>
        <button onClick={() => setOffset(Math.max(0, offset - limit))} disabled={offset === 0 || loading}>
          ← Previous
        </button>
        <span className="page">Page {page}</span>
        <button onClick={() => setOffset(offset + limit)} disabled={!hasNext || loading}>
          Next →
        </button>
      </footer>
    </div>
  );
}

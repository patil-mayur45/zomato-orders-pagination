import { useEffect, useMemo, useState } from "react";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/$/, "");
const PAGE_SIZES = [5, 10, 20];
const money = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const statusClass = (status = "") => status.toLowerCase().replace(/\s+/g, "-");
const dateOf = (order) => order.created_at ? new Date(order.created_at) : null;

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const submit = (event) => {
    event.preventDefault();
    if (!email.includes("@") || password.length < 4) {
      setError("Enter a valid email and a password with at least 4 characters.");
      return;
    }
    onLogin({ name: email.split("@")[0].replace(/[._-]/g, " "), email });
  };
  return <main className="login-page">
    <section className="login-art"><div className="art-top"><span className="brand-mark">z</span> <span>zomato<span className="brand-light"> orders</span></span></div>
      <div className="art-content"><span className="eyebrow">YOUR RESTAURANT, AT A GLANCE</span><h1>Good food.<br/><em>Great business.</em></h1><p>Everything happening across your orders, all in one place.</p>
        <div className="art-card"><div className="art-card-icon">↗</div><div><b>Orders are looking good</b><span>Your live operations snapshot awaits</span></div><span className="live-dot"/></div>
      </div><div className="art-footer">MADE FOR THE LOVE OF FOOD <span>✳</span></div>
    </section>
    <section className="login-panel"><div className="login-box"><div className="mobile-brand"><span className="brand-mark">z</span> zomato orders</div><span className="eyebrow red">WELCOME BACK</span><h2>Sign in to your<br/>dashboard</h2><p className="login-sub">Manage your restaurant with clarity.</p>
      <form onSubmit={submit}><label htmlFor="email">Email address</label><div className="input-wrap"><span>✉</span><input id="email" type="email" placeholder="you@restaurant.com" value={email} onChange={(e)=>setEmail(e.target.value)} required autoComplete="email"/></div>
        <label htmlFor="password">Password</label><div className="input-wrap"><span>♙</span><input id="password" type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={(e)=>setPassword(e.target.value)} required autoComplete="current-password"/><button className="reveal" type="button" onClick={()=>setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button></div>
        {error && <div className="login-error">{error}</div>}<button className="sign-in" type="submit">Sign in <span>→</span></button>
      </form><div className="demo-note"><span>✦</span><p><b>Demo access</b><br/>Use any valid email and a password of 4+ characters.</p></div><div className="login-legal">© 2026 Zomato Orders <span>Secure restaurant operations</span></div>
    </div></section>
  </main>;
}

function App() {
  const [user, setUser] = useState(() => { try { return JSON.parse(sessionStorage.getItem("zomato-demo-user")); } catch { return null; } });
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("all");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);
  const [section, setSection] = useState("Overview");

  useEffect(() => {
    const controller = new AbortController();
    async function loadAll() {
      setLoading(true); setError("");
      try {
        let offset = 0; let all = [];
        while (true) {
          const response = await fetch(`${API_URL}/api/orders?limit=100&offset=${offset}`, { signal: controller.signal });
          if (!response.ok) throw new Error(`Orders service responded with ${response.status}`);
          const batch = await response.json();
          if (!Array.isArray(batch)) throw new Error("Orders service returned an unexpected response");
          all = all.concat(batch); offset += batch.length;
          if (batch.length < 100 || batch.length === 0) break;
        }
        setOrders(all);
      } catch (err) {
        if (err.name !== "AbortError") {
          const isConnectionError = err instanceof TypeError || /failed to fetch|networkerror|fetch failed/i.test(err.message || "");
          setError(isConnectionError
            ? `Can't reach the orders API at ${API_URL}. Start the backend in a second terminal (cd backend, then npm start) and make sure MySQL is running.`
            : `${err.message}. Check that the backend and database are running.`);
        }
      }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }
    loadAll(); return () => controller.abort();
  }, []);

  const filtered = useMemo(() => {
    const now = new Date(); const cutoff = period === "7d" ? new Date(now.getTime() - 7*86400000) : period === "30d" ? new Date(now.getTime() - 30*86400000) : null;
    return orders.filter((o) => {
      const matchesPeriod = !cutoff || !dateOf(o) || dateOf(o) >= cutoff;
      const text = `${o.customer_name} ${o.restaurant_name} ${o.item} ${o.id}`.toLowerCase();
      const matchesStatus = statusFilter === "All" || (o.status || "").trim().toLowerCase() === statusFilter.toLowerCase();
      return matchesPeriod && matchesStatus && text.includes(query.trim().toLowerCase());
    });
  }, [orders, period, statusFilter, query]);
  const revenue = filtered.filter(o => o.status.toLowerCase() !== "cancelled").reduce((sum,o)=>sum+Number(o.price||0),0);
  const delivered = filtered.filter(o=>o.status.toLowerCase()==="delivered").length;
  const active = filtered.filter(o=>["preparing","out for delivery"].includes(o.status.toLowerCase())).length;
  const statuses = ["Delivered", "Preparing", "Out for delivery", "Cancelled"].map(name=>({name,count:filtered.filter(o=>o.status.toLowerCase()===name.toLowerCase()).length}));
  const restaurants = Object.values(filtered.reduce((acc,o)=>{const name=o.restaurant_name||"Unknown";acc[name]??={name,count:0,revenue:0};acc[name].count++;if(o.status.toLowerCase()!=="cancelled")acc[name].revenue+=Number(o.price||0);return acc;},{})).sort((a,b)=>b.revenue-a.revenue).slice(0,5);
  const pages = Math.max(1, Math.ceil(filtered.length / limit));
  const visible = filtered.slice((page-1)*limit, page*limit);
  const maxRestaurantRevenue = Math.max(1, ...restaurants.map(r=>r.revenue));
  const login = (value) => { sessionStorage.setItem("zomato-demo-user", JSON.stringify(value)); setUser(value); };
  const logout = () => { sessionStorage.removeItem("zomato-demo-user"); setUser(null); };
  const pickSection = (value) => { setSection(value); setPage(1); if(value === "Orders") document.getElementById("orders")?.scrollIntoView({behavior:"smooth"}); else window.scrollTo({top:0,behavior:"smooth"}); };
  if (!user) return <Login onLogin={login}/>;
  const firstName = user.name.split(" ")[0].replace(/^./, c=>c.toUpperCase());
  return <div className="dashboard-shell">
    <aside className="sidebar"><a className="brand" href="#top"><span className="brand-mark">z</span><span>zomato<small>ORDERS</small></span></a><div className="nav-label">WORKSPACE</div><nav>{[["◫","Overview"],["▤","Orders"],["▦","Restaurants"],["◷","Reports"]].map(([icon,name])=><button key={name} onClick={()=>pickSection(name)} className={`nav-item ${section===name?"selected":""}`}><span>{icon}</span>{name}{name==="Orders"&&<i>{orders.length}</i>}</button>)}</nav><div className="sidebar-bottom"><div className="help-box"><span>✳</span><b>Need a hand?</b><p>Your orders are synced from the live database.</p></div><button className="profile" onClick={logout}><span className="avatar">{firstName[0]}</span><span className="profile-name"><b>{firstName}</b><small>Restaurant admin</small></span><span className="logout-icon">↪</span></button></div></aside>
    <main className="main-area" id="top"><header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <b>{section}</b></div><div className="top-actions"><span className="sync-state"><i/> Live data</span><button className="icon-button" title="Refresh data" onClick={()=>window.location.reload()}>↻</button><button className="top-avatar" onClick={logout} title="Sign out">{firstName[0]}</button></div></header>
      <div className="content"><div className="welcome-row"><div><div className="eyebrow red">TUESDAY, {new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"long",year:"numeric"}).format(new Date()).toUpperCase()}</div><h1>Good to see you, {firstName} <span className="wave">✦</span></h1><p>Here’s what’s happening with your restaurant today.</p></div><label className="period-select"><span>◷</span><select value={period} onChange={e=>{setPeriod(e.target.value);setPage(1)}}><option value="all">All time</option><option value="30d">Last 30 days</option><option value="7d">Last 7 days</option></select><span className="chevron">⌄</span></label></div>
        {error && <div className="error-banner"><span>!</span><div><b>We couldn’t load your orders</b><p>{error}</p></div><button onClick={()=>window.location.reload()}>Retry</button></div>}
        {loading && <div className="loading-strip"><span className="spinner"/> Syncing your latest orders…</div>}
        <section className="stats-grid"><article className="stat-card"><div className="stat-top"><span>Total revenue</span><span className="stat-icon orange">₹</span></div><strong>{money(revenue)}</strong><div className="stat-foot"><span className="trend up">↗</span> From non-cancelled orders</div><div className="sparkline"><svg viewBox="0 0 120 25" preserveAspectRatio="none"><path d="M0 20 C15 18 17 22 30 14 S49 18 60 10 S76 14 88 7 S106 11 120 2"/></svg></div></article>
          <article className="stat-card"><div className="stat-top"><span>Total orders</span><span className="stat-icon purple">▤</span></div><strong>{filtered.length.toLocaleString("en-IN")}</strong><div className="stat-foot"><span className="stat-dot purple-dot"/> All orders in selected period</div><div className="mini-bars">{[28,45,34,59,42,76,54,88,67,100,72,91].map((h,i)=><i key={i} style={{height:`${h}%`}}/>)}</div></article>
          <article className="stat-card"><div className="stat-top"><span>Delivered</span><span className="stat-icon green">✓</span></div><strong>{delivered.toLocaleString("en-IN")}</strong><div className="stat-foot"><span className="stat-dot green-dot"/> {filtered.length?Math.round(delivered/filtered.length*100):0}% of total orders</div><div className="progress-track"><i style={{width:`${filtered.length?delivered/filtered.length*100:0}%`}}/></div></article>
          <article className="stat-card"><div className="stat-top"><span>In progress</span><span className="stat-icon blue">◷</span></div><strong>{active.toLocaleString("en-IN")}</strong><div className="stat-foot"><span className="stat-dot blue-dot"/> Preparing or out for delivery</div><div className="progress-track blue-track"><i style={{width:`${filtered.length?active/filtered.length*100:0}%`}}/></div></article></section>
        <section className="insights-grid"><article className="panel status-panel"><div className="panel-heading"><div><h2>Order status</h2><p>How your orders are progressing</p></div><span className="panel-menu">•••</span></div><div className="status-content"><div className="donut" style={{background:`conic-gradient(#27a879 0 ${filtered.length?statuses[0].count/filtered.length*100:0}%, #f2a840 ${filtered.length?statuses[0].count/filtered.length*100:0}% ${filtered.length?(statuses[0].count+statuses[1].count)/filtered.length*100:0}%, #5294db ${filtered.length?(statuses[0].count+statuses[1].count)/filtered.length*100:0}% ${filtered.length?(statuses[0].count+statuses[1].count+statuses[2].count)/filtered.length*100:0}%, #ed6975 ${filtered.length?(statuses[0].count+statuses[1].count+statuses[2].count)/filtered.length*100:0}% 100%)`}}><div><b>{filtered.length}</b><span>orders</span></div></div><div className="legend">{statuses.map((s,i)=><div key={s.name}><span><i className={`legend-dot dot-${i}`}/>{s.name}</span><b>{s.count}</b></div>)}</div></div></article>
          <article className="panel restaurants-panel"><div className="panel-heading"><div><h2>Top restaurants</h2><p>Ranked by order revenue</p></div><button className="text-button" onClick={()=>pickSection("Restaurants")}>View all <span>→</span></button></div><div className="restaurant-list">{restaurants.length?restaurants.map((r,i)=><div className="restaurant-row" key={r.name}><span className={`restaurant-rank rank-${i}`}>{String(i+1).padStart(2,"0")}</span><div className="restaurant-info"><div><b>{r.name}</b><span>{r.count} orders</span></div><div className="bar-track"><i style={{width:`${r.revenue/maxRestaurantRevenue*100}%`}}/></div></div><strong>{money(r.revenue)}</strong></div>):<div className="empty-insight">Restaurant stats will appear when orders are available.</div>}</div></article></section>
        <section className="panel orders-panel" id="orders"><div className="orders-heading"><div><h2>Recent orders</h2><p>A closer look at your latest activity <span className="live-label"><i/> LIVE</span></p></div><button className="export-button" onClick={()=>{const rows=["ID,Customer,Restaurant,Item,Quantity,Price,Status",...filtered.map(o=>[o.id,o.customer_name,o.restaurant_name,o.item,o.quantity,o.price,o.status].map(x=>`"${String(x??"").replaceAll('"','""')}"`).join(","))];const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv"}));a.download="zomato-orders.csv";a.click();URL.revokeObjectURL(a.href)}}><span>⇩</span> Export CSV</button></div>
          <div className="table-tools"><div className="search-box"><span>⌕</span><input aria-label="Search orders" placeholder="Search orders, customers..." value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/><kbd>⌘ K</kbd></div><label className="filter-select"><span>☷</span><select value={statusFilter} onChange={e=>{setStatusFilter(e.target.value);setPage(1)}}><option>All</option>{statuses.map(s=><option key={s.name}>{s.name}</option>)}</select><span>⌄</span></label></div>
          <div className="table-wrap"><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>RESTAURANT</th><th>ITEM</th><th>QTY</th><th>AMOUNT</th><th>STATUS</th></tr></thead><tbody>{visible.map(o=><tr key={o.id}><td className="order-id">#{String(o.id).padStart(4,"0")}</td><td><div className="customer-cell"><span className="customer-avatar">{(o.customer_name||"?")[0]}</span><b>{o.customer_name}</b></div></td><td>{o.restaurant_name}</td><td>{o.item}</td><td>{o.quantity}</td><td className="amount">{money(o.price)}</td><td><span className={`badge ${statusClass(o.status)}`}><i/>{o.status}</span></td></tr>)}{!visible.length&&<tr><td colSpan="7" className="empty-row">{loading?"Loading orders…":error?"Orders are temporarily unavailable.":"No orders match your filters."}</td></tr>}</tbody></table></div>
          <div className="table-footer"><span>Showing <b>{filtered.length?((page-1)*limit+1):0}–{Math.min(page*limit,filtered.length)}</b> of <b>{filtered.length}</b> orders</span><div className="pagination"><label>Rows <select value={limit} onChange={e=>{setLimit(Number(e.target.value));setPage(1)}}>{PAGE_SIZES.map(n=><option key={n}>{n}</option>)}</select></label><button disabled={page===1} onClick={()=>setPage(page-1)}>←</button><span>{page} / {pages}</span><button disabled={page>=pages} onClick={()=>setPage(page+1)}>→</button></div></div>
        </section><footer className="dashboard-footer">Zomato Orders <span>•</span> Your restaurant operations, simplified.</footer>
      </div>
    </main>
  </div>;
}

export default App;

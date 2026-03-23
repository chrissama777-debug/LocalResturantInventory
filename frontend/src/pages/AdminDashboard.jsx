import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalInventoryItems: 0,
    totalDishes: 0,
    totalOrders: 0,
    finance: null
  });
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchStats = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setError("");
      }
      setIsRefreshing(true);
      const [inventoryRes, dishRes, orderRes, financeRes] = await Promise.all([
        api.get("/inventory"),
        api.get("/dishes"),
        api.get("/orders"),
        api.get("/finance/summary")
      ]);
      setStats({
        totalInventoryItems: inventoryRes.data.length,
        totalDishes: dishRes.data.length,
        totalOrders: orderRes.data.length,
        finance: financeRes.data
      });
      setLastUpdated(new Date());
    } catch (fetchError) {
      setError(fetchError.response?.data?.message || "Failed to load dashboard data");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const intervalId = setInterval(() => {
      fetchStats({ silent: true });
    }, 10000);
    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="dashboard-grid">
      {error && <div className="error-banner">{error}</div>}

      <section className="card full-width">
        <div className="section-header">
          <h2>Admin Dashboard</h2>
          <div className="inline-meta">
            <span className="muted">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for first sync"}
            </span>
            <button className="btn btn-secondary" type="button" onClick={() => fetchStats()} disabled={isRefreshing}>
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <h3>📦 Inventory</h3>
        <div className="stat-value">{stats.totalInventoryItems}</div>
        <p>Total Items</p>
        <Link to="/inventory" className="btn btn-secondary">Manage Inventory</Link>
      </section>

      <section className="card">
        <h3>🍽️ Dishes</h3>
        <div className="stat-value">{stats.totalDishes}</div>
        <p>Total Dishes</p>
        <Link to="/dishes" className="btn btn-secondary">Manage Dishes</Link>
      </section>

      <section className="card">
        <h3>📋 Orders</h3>
        <div className="stat-value">{stats.totalOrders}</div>
        <p>Total Orders</p>
        <Link to="/orders" className="btn btn-secondary">View Orders</Link>
      </section>

      <section className="card">
        <h3>💰 Finance</h3>
        {stats.finance ? (
          <>
            <div className="stat-value">${stats.finance.netProfit > 0 ? stats.finance.netProfit.toFixed(2) : `-$${stats.finance.netLoss.toFixed(2)}`}</div>
            <p>{stats.finance.status}</p>
            <Link to="/finance" className="btn btn-secondary">View Details</Link>
          </>
        ) : (
          <p>Loading...</p>
        )}
      </section>

      {stats.finance && (
        <section className="card full-width">
          <h2>Financial Overview</h2>
          <div className="stats-grid">
            <div><strong>Revenue:</strong> ₨{stats.finance.totalRevenue.toFixed(2)}</div>
            <div><strong>Expenses:</strong> ₨{stats.finance.totalExpenses.toFixed(2)}</div>
            <div><strong>Order Costs:</strong> ₨{stats.finance.orderCosts.toFixed(2)}</div>
            <div><strong>Purchases:</strong> ₨{stats.finance.purchaseExpenses.toFixed(2)}</div>
            <div><strong>Net Profit:</strong> ₨{stats.finance.netProfit.toFixed(2)}</div>
            <div><strong>Net Loss:</strong> ₨{stats.finance.netLoss.toFixed(2)}</div>
          </div>
        </section>
      )}
    </div>
  );
}

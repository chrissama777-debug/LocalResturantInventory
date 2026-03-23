import { useEffect, useState } from "react";
import api from "../services/api";

export default function FinancePage() {
  const [finance, setFinance] = useState(null);
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchFinance = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setError("");
      }
      setIsRefreshing(true);
      const financeRes = await api.get("/finance/summary");
      setFinance(financeRes.data);
      setLastUpdated(new Date());
    } catch (fetchError) {
      setError(fetchError.response?.data?.message || "Failed to load financial data");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFinance();
    const intervalId = setInterval(() => {
      fetchFinance({ silent: true });
    }, 10000);
    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="dashboard-grid">
      {error && <div className="error-banner">{error}</div>}

      <section className="card full-width">
        <div className="section-header">
          <h2>Financial Summary</h2>
          <div className="inline-meta">
            <span className="muted">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for first sync"}
            </span>
            <button className="btn btn-secondary" type="button" onClick={() => fetchFinance()} disabled={isRefreshing}>
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
        {finance ? (
          <div className="stats-grid">
            <div><strong>Revenue:</strong> ₨{finance.totalRevenue.toFixed(2)}</div>
            <div><strong>Expenses:</strong> ₨{finance.totalExpenses.toFixed(2)}</div>
            <div><strong>Order Costs:</strong> ₨{finance.orderCosts.toFixed(2)}</div>
            <div><strong>Purchases:</strong> ₨{finance.purchaseExpenses.toFixed(2)}</div>
            <div><strong>Net Profit:</strong> ₨{finance.netProfit.toFixed(2)}</div>
            <div><strong>Net Loss:</strong> ₨{finance.netLoss.toFixed(2)}</div>
            <div><strong>Status:</strong> {finance.status}</div>
          </div>
        ) : (
          <p>Loading financials...</p>
        )}
      </section>
    </div>
  );
}

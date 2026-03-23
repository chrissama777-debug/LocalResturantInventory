import { useEffect, useState } from "react";
import api from "../services/api";

export default function PurchasingPage() {
  const [inventory, setInventory] = useState([]);
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setError("");
      }
      setIsRefreshing(true);
      const inventoryRes = await api.get("/inventory");
      setInventory(inventoryRes.data);
      setLastUpdated(new Date());
    } catch (fetchError) {
      setError(fetchError.response?.data?.message || "Failed to load purchases");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const intervalId = setInterval(() => {
      fetchData({ silent: true });
    }, 5000); // Auto-refresh every 5 seconds
    return () => clearInterval(intervalId);
  }, []);

  const formatUnit = (unit) => {
    if (unit === "gram" || unit === "g") return "g";
    if (unit === "kilogram" || unit === "kg") return "kg";
    return unit;
  };

  return (
    <div className="dashboard-grid">
      {error && <div className="error-banner">{error}</div>}

      <section className="card full-width">
        <div className="section-header">
          <h2>Purchase & Billing Tracker</h2>
          <div className="inline-meta">
            <span className="muted">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for first sync"}
            </span>
            <button className="btn btn-secondary" type="button" onClick={() => fetchData()} disabled={isRefreshing}>
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
        <p className="muted">Auto-synced from Inventory page. Purchases are recorded automatically.</p>
      </section>

      <section className="card full-width">
        <h2>All Purchases (Auto-Updated)</h2>
        {inventory.length === 0 ? (
          <p className="muted">No purchases recorded yet. Go to Inventory page to record purchases.</p>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Item Name</th>
                  <th>Quantity</th>
                  <th>Unit Cost (₨)</th>
                  <th>Total (₨)</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{parseInt(item.quantity, 10)} {formatUnit(item.unit)}</td>
                    <td>₨{item.purchasePrice.toFixed(2)}</td>
                    <td>₨{(item.quantity * item.purchasePrice).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: "16px", padding: "16px", background: "#f0fdf4", borderRadius: "6px", fontWeight: "600", fontSize: "16px" }}>
              Total Purchase Billing: ₨{inventory.reduce((sum, item) => sum + (item.quantity * item.purchasePrice), 0).toFixed(2)}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

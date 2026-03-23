import { useEffect, useState } from "react";
import api from "../services/api";

export default function DailySalesPage() {
  const [dishes, setDishes] = useState([]);
  const [sales, setSales] = useState({});
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchDishes = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setError("");
      }
      setIsRefreshing(true);
      const dishRes = await api.get("/dishes");
      setDishes(dishRes.data);
      
      // Initialize sales tracking
      const initialSales = {};
      dishRes.data.forEach((dish) => {
        initialSales[dish.id] = localStorage.getItem(`sales_${dish.id}`) ? 
          parseInt(localStorage.getItem(`sales_${dish.id}`)) : 0;
      });
      setSales(initialSales);
      setLastUpdated(new Date());
    } catch (fetchError) {
      setError(fetchError.response?.data?.message || "Failed to load dishes");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDishes();
  }, []);

  const updateSale = (dishId, quantity) => {
    const parsedQuantity = parseInt(quantity, 10);
    const safeQuantity = Number.isNaN(parsedQuantity) ? 0 : parsedQuantity;
    const newSales = { ...sales, [dishId]: Math.max(0, safeQuantity) };
    setSales(newSales);
    localStorage.setItem(`sales_${dishId}`, newSales[dishId]);
  };

  const incrementSale = (dishId) => {
    updateSale(dishId, (sales[dishId] || 0) + 1);
  };

  const decrementSale = (dishId) => {
    updateSale(dishId, Math.max(0, (sales[dishId] || 0) - 1));
  };

  const getPrice = (dishId) => {
    const dish = dishes.find((d) => d.id === dishId);
    return dish ? dish.price : 0;
  };

  const getTotalEarnings = () => {
    return Object.keys(sales).reduce((sum, dishId) => {
      return sum + (sales[dishId] * getPrice(parseInt(dishId)));
    }, 0);
  };

  const resetDaily = () => {
    if (window.confirm("Reset all sales for today?")) {
      const resetSales = {};
      dishes.forEach((dish) => {
        resetSales[dish.id] = 0;
        localStorage.removeItem(`sales_${dish.id}`);
      });
      setSales(resetSales);
    }
  };

  return (
    <div className="dashboard-grid">
      {error && <div className="error-banner">{error}</div>}

      <section className="card full-width">
        <div className="section-header">
          <h2>Daily Sales Tracker</h2>
          <div className="inline-meta">
            <span className="muted">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for first sync"}
            </span>
            <button className="btn btn-secondary" type="button" onClick={() => fetchDishes()} disabled={isRefreshing}>
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
        <p className="muted">Track how many dishes were served today</p>
      </section>

      {dishes.length === 0 ? (
        <section className="card full-width">
          <p className="muted">No dishes in menu. Please add dishes first.</p>
        </section>
      ) : (
        <>
          <section className="card full-width">
            <h2>Dishes Served Today</h2>
            <table>
              <thead>
                <tr>
                  <th>Dish Name</th>
                  <th>Price (₨)</th>
                  <th>Quantity Sold</th>
                  <th>Total (₨)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {dishes.map((dish) => (
                  <tr key={dish.id}>
                    <td>{dish.name}</td>
                    <td>₨{dish.price.toFixed(2)}</td>
                    <td style={{ fontSize: "18px", fontWeight: "700" }}>
                      {parseInt(sales[dish.id] || 0, 10)}
                    </td>
                    <td style={{ fontSize: "16px", fontWeight: "600" }}>
                      ₨{((sales[dish.id] || 0) * dish.price).toFixed(2)}
                    </td>
                    <td>
                      <div className="row" style={{ gap: "4px", justifyContent: "flex-start" }}>
                        <button
                          className="btn"
                          style={{
                            padding: "8px 16px",
                            fontSize: "14px",
                            background: "#10b981",
                            minWidth: "auto"
                          }}
                          onClick={() => incrementSale(dish.id)}
                        >
                          +
                        </button>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={sales[dish.id] || 0}
                          onChange={(e) => updateSale(dish.id, e.target.value)}
                          style={{
                            width: "60px",
                            padding: "8px",
                            textAlign: "center",
                            fontSize: "14px",
                            fontWeight: "600"
                          }}
                        />
                        <button
                          className="btn"
                          style={{
                            padding: "8px 16px",
                            fontSize: "14px",
                            background: "#ef4444",
                            minWidth: "auto"
                          }}
                          onClick={() => decrementSale(dish.id)}
                        >
                          −
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card full-width">
            <h2>Daily Summary</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "16px" }}>
              <div style={{ padding: "16px", background: "#eff6ff", borderRadius: "8px", border: "2px solid #3b82f6" }}>
                <div style={{ fontSize: "14px", color: "#666", marginBottom: "8px" }}>Total Dishes Served</div>
                <div style={{ fontSize: "32px", fontWeight: "900", color: "#2563eb" }}>
                  {Object.values(sales).reduce((sum, q) => sum + (parseInt(q || 0, 10) || 0), 0)}
                </div>
              </div>
              <div style={{ padding: "16px", background: "#f0fdf4", borderRadius: "8px", border: "2px solid #10b981" }}>
                <div style={{ fontSize: "14px", color: "#666", marginBottom: "8px" }}>Total Earnings</div>
                <div style={{ fontSize: "32px", fontWeight: "900", color: "#059669" }}>
                  ₨{getTotalEarnings().toFixed(2)}
                </div>
              </div>
            </div>
            <div style={{ marginTop: "16px" }}>
              <h3>Breakdown by Dish</h3>
              <table>
                <thead>
                  <tr>
                    <th>Dish</th>
                    <th>Quantity</th>
                    <th>Earning (₨)</th>
                  </tr>
                </thead>
                <tbody>
                  {dishes
                    .filter((dish) => (sales[dish.id] || 0) > 0)
                    .map((dish) => (
                      <tr key={dish.id}>
                        <td>{dish.name}</td>
                        <td>{parseInt(sales[dish.id] || 0, 10)}</td>
                        <td>₨{((sales[dish.id] || 0) * dish.price).toFixed(2)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <button
              className="btn btn-secondary"
              style={{ marginTop: "12px" }}
              onClick={resetDaily}
            >
              Reset Daily Sales
            </button>
          </section>
        </>
      )}
    </div>
  );
}

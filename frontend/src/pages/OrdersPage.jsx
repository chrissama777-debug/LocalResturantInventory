import { useEffect, useState } from "react";
import api from "../services/api";

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchOrders = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setError("");
      }
      setIsRefreshing(true);
      const orderRes = await api.get("/orders");
      setOrders(orderRes.data);
      setLastUpdated(new Date());
    } catch (fetchError) {
      setError(fetchError.response?.data?.message || "Failed to load orders");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const intervalId = setInterval(() => {
      fetchOrders({ silent: true });
    }, 10000);
    return () => clearInterval(intervalId);
  }, []);

  const updateStatus = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      fetchOrders();
    } catch (updateError) {
      setError(updateError.response?.data?.message || "Unable to update order status");
    }
  };

  return (
    <div className="dashboard-grid">
      {error && <div className="error-banner">{error}</div>}

      <section className="card full-width">
        <div className="section-header">
          <h2>All Orders</h2>
          <div className="inline-meta">
            <span className="muted">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for first sync"}
            </span>
            <button className="btn btn-secondary" type="button" onClick={() => fetchOrders()} disabled={isRefreshing}>
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Worker</th>
              <th>Items</th>
              <th>Revenue</th>
              <th>Cost</th>
              <th>Status</th>
              <th>Ordered</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.id}</td>
                <td>{order.worker.name}</td>
                <td>
                  {order.items.map((item) => `${item.dish.name} x${item.quantity}`).join(", ")}
                </td>
                <td>₨{order.totalRevenue.toFixed(2)}</td>
                <td>₨{order.totalCost.toFixed(2)}</td>
                <td>{order.status}</td>
                <td>{new Date(order.orderedAt).toLocaleString()}</td>
                <td>
                  <div className="row">
                    <button className="btn btn-secondary" onClick={() => updateStatus(order.id, "PREPARING")}>Preparing</button>
                    <button className="btn btn-secondary" onClick={() => updateStatus(order.id, "SERVED")}>Served</button>
                    <button className="btn btn-secondary" onClick={() => updateStatus(order.id, "CANCELLED")}>Cancel</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

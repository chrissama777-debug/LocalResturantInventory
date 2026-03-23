import { useEffect, useState } from "react";
import api from "../services/api";

export default function WorkerDashboard() {
  const [dishes, setDishes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [orderItems, setOrderItems] = useState([{ dishId: "", quantity: 1 }]);

  const fetchData = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setError("");
      }
      setIsRefreshing(true);
      const [dishRes, orderRes] = await Promise.all([api.get("/dishes"), api.get("/orders")]);
      setDishes(dishRes.data);
      setOrders(orderRes.data);
      setLastUpdated(new Date());
    } catch (fetchError) {
      setError(fetchError.response?.data?.message || "Failed to load worker dashboard");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const intervalId = setInterval(() => {
      fetchData({ silent: true });
    }, 10000);
    return () => clearInterval(intervalId);
  }, []);

  const addOrderLine = () => {
    setOrderItems((current) => [...current, { dishId: "", quantity: 1 }]);
  };

  const updateOrderLine = (index, key, value) => {
    setOrderItems((current) => {
      const updated = [...current];
      updated[index] = { ...updated[index], [key]: value };
      return updated;
    });
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    try {
      await api.post("/orders", {
        items: orderItems.map((item) => ({
          dishId: Number(item.dishId),
          quantity: Number(item.quantity)
        }))
      });
      setOrderItems([{ dishId: "", quantity: 1 }]);
      fetchData();
    } catch (submitError) {
      setError(submitError.response?.data?.message || "Unable to create order");
    }
  };

  const updateStatus = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      fetchData();
    } catch (updateError) {
      setError(updateError.response?.data?.message || "Unable to update order status");
    }
  };

  return (
    <div className="dashboard-grid">
      {error && <div className="error-banner">{error}</div>}

      <section className="card">
        <h2>Create Order</h2>
        <form className="form-grid" onSubmit={submitOrder}>
          {orderItems.map((item, index) => (
            <div className="row" key={index}>
              <select value={item.dishId} onChange={(e) => updateOrderLine(index, "dishId", e.target.value)} required>
                <option value="">Select dish</option>
                {dishes.map((dish) => (
                  <option key={dish.id} value={dish.id}>
                    {dish.name} (₨{dish.price.toFixed(2)})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                value={item.quantity}
                onChange={(e) => updateOrderLine(index, "quantity", e.target.value)}
                required
              />
            </div>
          ))}
          <button className="btn btn-secondary" type="button" onClick={addOrderLine}>Add Dish</button>
          <button className="btn" type="submit">Place Order</button>
        </form>
      </section>

      <section className="card full-width">
        <div className="section-header">
          <h2>Orders</h2>
          <div className="inline-meta">
            <span className="muted">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for first sync"}
            </span>
            <button className="btn btn-secondary" type="button" onClick={() => fetchData()} disabled={isRefreshing}>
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

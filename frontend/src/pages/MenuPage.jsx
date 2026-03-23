import { useEffect, useState } from "react";
import api from "../services/api";

export default function MenuPage() {
  const [dishes, setDishes] = useState([]);
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const [newDish, setNewDish] = useState({
    name: "",
    price: 0,
    quantity: 0
  });

  const [editForm, setEditForm] = useState({});

  const fetchDishes = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setError("");
      }
      setIsRefreshing(true);
      const dishRes = await api.get("/dishes");
      setDishes(dishRes.data);
      setLastUpdated(new Date());
    } catch (fetchError) {
      setError(fetchError.response?.data?.message || "Failed to load dishes");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDishes();
    const intervalId = setInterval(() => {
      fetchDishes({ silent: true });
    }, 10000);
    return () => clearInterval(intervalId);
  }, []);

  const createDish = async (event) => {
    event.preventDefault();
    try {
      await api.post("/dishes", {
        name: newDish.name,
        price: Number(newDish.price),
        quantity: parseInt(newDish.quantity, 10) || 0,
        ingredients: []
      });
      setNewDish({ name: "", price: 0, quantity: 0 });
      fetchDishes();
    } catch (submitError) {
      setError(submitError.response?.data?.message || "Unable to create dish");
    }
  };

  const updateDishQuantity = async (dishId, delta) => {
    try {
      await api.patch(`/dishes/${dishId}/quantity`, { delta });
      fetchDishes({ silent: true });
    } catch (submitError) {
      setError(submitError.response?.data?.message || "Unable to update dish quantity");
    }
  };

  return (
    <div className="dashboard-grid">
      {error && <div className="error-banner">{error}</div>}

      <section className="card full-width">
        <div className="section-header">
          <h2>Menu Management</h2>
          <div className="inline-meta">
            <span className="muted">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for first sync"}
            </span>
            <button className="btn btn-secondary" type="button" onClick={() => fetchDishes()} disabled={isRefreshing}>
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Add New Dish</h2>
        <form className="form-grid" onSubmit={createDish}>
          <input
            placeholder="Dish name"
            value={newDish.name}
            onChange={(e) => setNewDish({ ...newDish, name: e.target.value })}
            required
          />
          <input
            placeholder="Selling Price (₨)"
            type="number"
            step="0.01"
            value={newDish.price}
            onChange={(e) => setNewDish({ ...newDish, price: e.target.value })}
            required
          />
          <input
            placeholder="Quantity"
            type="number"
            min="0"
            step="1"
            value={newDish.quantity}
            onChange={(e) => setNewDish({ ...newDish, quantity: e.target.value })}
            required
          />
          <button className="btn" type="submit">Add to Menu</button>
        </form>
      </section>

      <section className="card full-width">
        <h2>Menu Items</h2>
        {dishes.length === 0 ? (
          <p className="muted">No dishes in menu yet</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Dish Name</th>
                <th>Selling Price (₨)</th>
                <th>Quantity</th>
                <th>Update Quantity</th>
              </tr>
            </thead>
            <tbody>
              {dishes.map((dish) => (
                <tr key={dish.id}>
                  <td>{dish.name}</td>
                  <td>₨{dish.price.toFixed(2)}</td>
                  <td>{parseInt(dish.quantity || 0, 10)}</td>
                  <td>
                    <div className="row" style={{ gap: "6px", justifyContent: "flex-start" }}>
                      <button
                        className="btn"
                        type="button"
                        onClick={() => updateDishQuantity(dish.id, 1)}
                        style={{ minWidth: "40px", padding: "8px 12px" }}
                      >
                        +
                      </button>
                      <button
                        className="btn"
                        type="button"
                        onClick={() => updateDishQuantity(dish.id, -1)}
                        style={{ minWidth: "40px", padding: "8px 12px" }}
                      >
                        −
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

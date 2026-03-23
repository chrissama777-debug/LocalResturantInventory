import { useEffect, useState } from "react";
import api from "../services/api";

export default function DishesPage() {
  const [inventory, setInventory] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [dishForm, setDishForm] = useState({
    name: "",
    price: 0,
    ingredients: [{ inventoryItemId: "", quantityNeeded: 0 }]
  });

  const fetchData = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setError("");
      }
      setIsRefreshing(true);
      const [inventoryRes, dishRes] = await Promise.all([
        api.get("/inventory"),
        api.get("/dishes")
      ]);
      setInventory(inventoryRes.data);
      setDishes(dishRes.data);
      setLastUpdated(new Date());
    } catch (fetchError) {
      setError(fetchError.response?.data?.message || "Failed to load data");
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

  const addDishIngredient = () => {
    setDishForm((current) => ({
      ...current,
      ingredients: [...current.ingredients, { inventoryItemId: "", quantityNeeded: 0 }]
    }));
  };

  const updateDishIngredient = (index, key, value) => {
    setDishForm((current) => {
      const ingredients = [...current.ingredients];
      ingredients[index] = { ...ingredients[index], [key]: value };
      return { ...current, ingredients };
    });
  };

  const createDish = async (event) => {
    event.preventDefault();
    try {
      await api.post("/dishes", {
        name: dishForm.name,
        price: Number(dishForm.price),
        ingredients: dishForm.ingredients.map((ingredient) => ({
          inventoryItemId: Number(ingredient.inventoryItemId),
          quantityNeeded: Number(ingredient.quantityNeeded)
        }))
      });
      setDishForm({ name: "", price: 0, ingredients: [{ inventoryItemId: "", quantityNeeded: 0 }] });
      fetchData();
    } catch (submitError) {
      setError(submitError.response?.data?.message || "Unable to create dish");
    }
  };

  return (
    <div className="dashboard-grid">
      {error && <div className="error-banner">{error}</div>}

      <section className="card full-width">
        <div className="section-header">
          <h2>Dish Management</h2>
          <div className="inline-meta">
            <span className="muted">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for first sync"}
            </span>
            <button className="btn btn-secondary" type="button" onClick={() => fetchData()} disabled={isRefreshing}>
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Create Dish</h2>
        <form className="form-grid" onSubmit={createDish}>
          <input placeholder="Dish name" value={dishForm.name} onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })} required />
          <input placeholder="Selling price" type="number" step="0.01" value={dishForm.price} onChange={(e) => setDishForm({ ...dishForm, price: e.target.value })} required />
          {dishForm.ingredients.map((ingredient, index) => (
            <div key={`${index}-ingredient`} className="row">
              <select value={ingredient.inventoryItemId} onChange={(e) => updateDishIngredient(index, "inventoryItemId", e.target.value)} required>
                <option value="">Ingredient</option>
                {inventory.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
              <input
                placeholder="Qty needed"
                type="number"
                step="0.01"
                value={ingredient.quantityNeeded}
                onChange={(e) => updateDishIngredient(index, "quantityNeeded", e.target.value)}
                required
              />
            </div>
          ))}
          <button className="btn btn-secondary" type="button" onClick={addDishIngredient}>Add Ingredient</button>
          <button className="btn" type="submit">Create Dish</button>
        </form>
      </section>

      <section className="card full-width">
        <h2>All Dishes</h2>
        <table>
          <thead>
            <tr>
              <th>Dish</th>
              <th>Price</th>
              <th>Ingredients</th>
            </tr>
          </thead>
          <tbody>
            {dishes.map((dish) => (
              <tr key={dish.id}>
                <td>{dish.name}</td>
                <td>₨{dish.price.toFixed(2)}</td>
                <td>
                  {dish.ingredients.map((ingredient) => `${ingredient.inventoryItem.name} (${ingredient.quantityNeeded})`).join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

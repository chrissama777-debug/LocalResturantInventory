import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

export default function InventoryPage() {
  const [inventory, setInventory] = useState([]);
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [inventoryForm, setInventoryForm] = useState({
    name: ""
  });

  const [purchaseForm, setPurchaseForm] = useState({ itemId: "", quantity: 0, purchaseUnit: "g", unitCost: 0, notes: "" });

  const fetchInventory = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setError("");
      }
      setIsRefreshing(true);
      const inventoryRes = await api.get("/inventory");
      setInventory(inventoryRes.data);
      setLastUpdated(new Date());
    } catch (fetchError) {
      setError(fetchError.response?.data?.message || "Failed to load inventory");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchInventory();
    const intervalId = setInterval(() => {
      fetchInventory({ silent: true });
    }, 10000);
    return () => clearInterval(intervalId);
  }, []);

  const lowStockItems = useMemo(
    () => inventory.filter((item) => item.quantity <= item.reorderLevel),
    [inventory]
  );

  const formatUnit = (unit) => {
    if (unit === "gram" || unit === "g") return "g";
    if (unit === "kilogram" || unit === "kg") return "kg";
    return unit;
  };

  const convertToItemUnit = (quantity, inputUnit, itemUnit) => {
    const normalizedInputUnit = formatUnit(inputUnit);
    const normalizedItemUnit = formatUnit(itemUnit);

    if (normalizedInputUnit === normalizedItemUnit) {
      return quantity;
    }

    if (normalizedInputUnit === "g" && normalizedItemUnit === "kg") {
      return quantity / 1000;
    }

    if (normalizedInputUnit === "kg" && normalizedItemUnit === "g") {
      return quantity * 1000;
    }

    return quantity;
  };

  const createInventoryItem = async (event) => {
    event.preventDefault();
    try {
      await api.post("/inventory", {
        name: inventoryForm.name,
        unit: "g",
        quantity: 0,
        reorderLevel: 0,
        purchasePrice: 0
      });
      setInventoryForm({ name: "" });
      fetchInventory();
    } catch (submitError) {
      setError(submitError.response?.data?.message || "Unable to create inventory item");
    }
  };

  const addPurchase = async (event) => {
    event.preventDefault();
    try {
      const selectedItem = inventory.find((item) => String(item.id) === String(purchaseForm.itemId));
      const rawQuantity = parseInt(purchaseForm.quantity, 10);
      const quantityInItemUnit = convertToItemUnit(rawQuantity, purchaseForm.purchaseUnit, selectedItem?.unit);

      await api.post(`/inventory/${purchaseForm.itemId}/purchase`, {
        quantity: quantityInItemUnit,
        unitCost: Number(purchaseForm.unitCost),
        notes: purchaseForm.notes || undefined
      });
      setPurchaseForm({ itemId: "", quantity: 0, purchaseUnit: "g", unitCost: 0, notes: "" });
      fetchInventory();
    } catch (submitError) {
      setError(submitError.response?.data?.message || "Unable to add purchase");
    }
  };

  return (
    <div className="dashboard-grid">
      {error && <div className="error-banner">{error}</div>}

      <section className="card full-width">
        <div className="section-header">
          <h2>Inventory Management</h2>
          <div className="inline-meta">
            <span className="muted">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for first sync"}
            </span>
            <button className="btn btn-secondary" type="button" onClick={() => fetchInventory()} disabled={isRefreshing}>
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Create Inventory Item</h2>
        <form className="form-grid" onSubmit={createInventoryItem}>
          <input placeholder="Item name" value={inventoryForm.name} onChange={(e) => setInventoryForm({ ...inventoryForm, name: e.target.value })} required />
          <button className="btn" type="submit">Add Item</button>
        </form>
      </section>

      <section className="card">
        <h2>Record Purchase</h2>
        <form className="form-grid" onSubmit={addPurchase}>
          <label style={{ display: "block", marginBottom: "8px", fontWeight: "600" }}>Item Name</label>
          <select
            value={purchaseForm.itemId}
            onChange={(e) => {
              const selectedItem = inventory.find((item) => String(item.id) === String(e.target.value));
              setPurchaseForm({
                ...purchaseForm,
                itemId: e.target.value,
                purchaseUnit: formatUnit(selectedItem?.unit || "g")
              });
            }}
            required
          >
            <option value="">Select item</option>
            {inventory.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
          <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", marginTop: "12px" }}>Quantity</label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "8px", alignItems: "center" }}>
            <input
              placeholder="Enter quantity"
              type="number"
              min="1"
              step="1"
              value={purchaseForm.quantity || ""}
              onChange={(e) => setPurchaseForm({ ...purchaseForm, quantity: e.target.value })}
              required
            />
            <select
              value={purchaseForm.purchaseUnit}
              onChange={(e) => setPurchaseForm({ ...purchaseForm, purchaseUnit: e.target.value })}
              style={{ width: "80px" }}
            >
              <option value="g">g</option>
              <option value="kg">kg</option>
            </select>
          </div>
          <p className="muted" style={{ marginTop: "6px" }}>
            Unit: {formatUnit(inventory.find((item) => String(item.id) === String(purchaseForm.itemId))?.unit) || "Select item first"}
          </p>
          <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", marginTop: "12px" }}>Unit Cost (₨)</label>
          <input
            placeholder="Enter unit cost"
            type="number"
            step="0.01"
            value={purchaseForm.unitCost || ""}
            onChange={(e) => setPurchaseForm({ ...purchaseForm, unitCost: e.target.value })}
            required
          />
          <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", marginTop: "12px" }}>Notes (Optional)</label>
          <input
            placeholder="Add notes"
            value={purchaseForm.notes}
            onChange={(e) => setPurchaseForm({ ...purchaseForm, notes: e.target.value })}
          />
          <button className="btn" type="submit" style={{ marginTop: "12px" }}>Record Purchase</button>
        </form>
      </section>

      <section className="card full-width">
        <h2>Inventory Levels</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Qty</th>
              <th>Unit</th>
              <th>Reorder</th>
              <th>Last Purchase Price</th>
            </tr>
          </thead>
          <tbody>
            {inventory.map((item) => (
              <tr key={item.id} className={item.quantity <= item.reorderLevel ? "danger" : ""}>
                <td>{item.name}</td>
                <td>{parseInt(item.quantity, 10)}</td>
                <td>{formatUnit(item.unit)}</td>
                <td>{item.reorderLevel.toFixed(2)}</td>
                <td>₨{item.purchasePrice.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {lowStockItems.length > 0 && (
          <p className="warning">Low stock alert: {lowStockItems.map((item) => item.name).join(", ")}</p>
        )}
      </section>
    </div>
  );
}

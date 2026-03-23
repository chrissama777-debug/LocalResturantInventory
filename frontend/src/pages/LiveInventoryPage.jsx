import { useEffect, useState } from "react";
import api from "../services/api";

export default function LiveInventoryPage() {
  const [inventory, setInventory] = useState([]);
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [quickPurchaseId, setQuickPurchaseId] = useState(null);
  const [quickPurchase, setQuickPurchase] = useState({ quantity: 0, unitCost: 0, notes: "" });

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
    }, 5000); // Refresh every 5 seconds for live updates
    return () => clearInterval(intervalId);
  }, []);

  const lowStockItems = inventory.filter((item) => item.quantity <= item.reorderLevel);
  const normalItems = inventory.filter((item) => item.quantity > item.reorderLevel);

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditForm({
      quantity: item.quantity,
      reorderLevel: item.reorderLevel,
      purchasePrice: item.purchasePrice
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEdit = async (id) => {
    try {
      setError("");
      // Update using purchase endpoint or direct update
      // Since we don't have a direct update endpoint, we'll use purchase to adjust
      const item = inventory.find((i) => i.id === id);
      if (!item) return;

      const quantityDiff = editForm.quantity - item.quantity;
      
      if (quantityDiff !== 0) {
        // Use purchase API to adjust quantity
        await api.post(`/inventory/${id}/purchase`, {
          quantity: Math.abs(quantityDiff),
          unitCost: editForm.purchasePrice || item.purchasePrice,
          notes: quantityDiff > 0 ? "Quantity adjustment" : "Quantity adjustment (reduction)"
        });
      }

      // Note: Ideally, you'd have a direct update endpoint for reorderLevel and purchasePrice
      // For now, we're using the purchase endpoint for quantity adjustments
      
      setEditingId(null);
      setEditForm({});
      fetchInventory();
    } catch (submitError) {
      setError(submitError.response?.data?.message || "Unable to update inventory");
    }
  };

  const startQuickPurchase = (id) => {
    setQuickPurchaseId(id);
    setQuickPurchase({ quantity: 0, unitCost: 0, notes: "" });
  };

  const submitQuickPurchase = async (id) => {
    try {
      setError("");
      await api.post(`/inventory/${id}/purchase`, {
        quantity: Number(quickPurchase.quantity),
        unitCost: Number(quickPurchase.unitCost),
        notes: quickPurchase.notes || "Quick purchase"
      });
      setQuickPurchaseId(null);
      setQuickPurchase({ quantity: 0, unitCost: 0, notes: "" });
      fetchInventory();
    } catch (submitError) {
      setError(submitError.response?.data?.message || "Unable to record purchase");
    }
  };

  return (
    <div className="dashboard-grid">
      {error && <div className="error-banner">{error}</div>}

      <section className="card full-width">
        <div className="section-header">
          <h2>Live Inventory Monitor</h2>
          <div className="inline-meta">
            <span className="muted">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for first sync"}
            </span>
            <button className="btn btn-secondary" type="button" onClick={() => fetchInventory()} disabled={isRefreshing}>
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
        <p className="muted">Auto-refreshing every 5 seconds. Low-stock items highlighted in red.</p>
      </section>

      {lowStockItems.length > 0 && (
        <section className="card full-width">
          <h3 style={{ color: "#dc2626", marginTop: 0 }}>⚠️ Low Stock Alert ({lowStockItems.length})</h3>
          <table>
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Current Qty</th>
                <th>Reorder Level</th>
                <th>Unit</th>
                <th>Price</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {lowStockItems.map((item) => (
                <tr key={item.id} className="danger">
                  <td>
                    {editingId === item.id ? (
                      <input
                        type="text"
                        value={item.name}
                        disabled
                        style={{ width: "100%", padding: "8px", border: "none", background: "transparent" }}
                      />
                    ) : (
                      item.name
                    )}
                  </td>
                  <td>
                    {editingId === item.id ? (
                      <input
                        type="number"
                        step="0.01"
                        value={editForm.quantity}
                        onChange={(e) => setEditForm({ ...editForm, quantity: Number(e.target.value) })}
                        style={{ width: "80px", padding: "8px" }}
                      />
                    ) : (
                      item.quantity.toFixed(2)
                    )}
                  </td>
                  <td>
                    {editingId === item.id ? (
                      <input
                        type="number"
                        step="0.01"
                        value={editForm.reorderLevel}
                        onChange={(e) => setEditForm({ ...editForm, reorderLevel: Number(e.target.value) })}
                        style={{ width: "80px", padding: "8px" }}
                      />
                    ) : (
                      item.reorderLevel.toFixed(2)
                    )}
                  </td>
                  <td>{item.unit}</td>
                  <td>
                    {editingId === item.id ? (
                      <input
                        type="number"
                        step="0.01"
                        value={editForm.purchasePrice}
                        onChange={(e) => setEditForm({ ...editForm, purchasePrice: Number(e.target.value) })}
                        style={{ width: "80px", padding: "8px" }}
                      />
                    ) : (
                      `₨${item.purchasePrice.toFixed(2)}`
                    )}
                  </td>
                  <td>
                    <div className="row" style={{ gap: "4px" }}>
                      {editingId === item.id ? (
                        <>
                          <button
                            className="btn"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={() => saveEdit(item.id)}
                          >
                            Save
                          </button>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={cancelEdit}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={() => startEdit(item)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn"
                            style={{ padding: "6px 10px", fontSize: "12px", background: "#10b981" }}
                            onClick={() => startQuickPurchase(item.id)}
                          >
                            Order
                          </button>
                        </>
                      )}
                    </div>
                    {quickPurchaseId === item.id && (
                      <div style={{ marginTop: "8px", padding: "8px", background: "#f3f4f6", borderRadius: "6px" }}>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Qty"
                          value={quickPurchase.quantity}
                          onChange={(e) => setQuickPurchase({ ...quickPurchase, quantity: e.target.value })}
                          style={{ width: "50px", padding: "4px", marginRight: "4px" }}
                        />
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Cost"
                          value={quickPurchase.unitCost}
                          onChange={(e) => setQuickPurchase({ ...quickPurchase, unitCost: e.target.value })}
                          style={{ width: "50px", padding: "4px", marginRight: "4px" }}
                        />
                        <button
                          className="btn"
                          style={{ padding: "4px 8px", fontSize: "11px" }}
                          onClick={() => submitQuickPurchase(item.id)}
                        >
                          Save
                        </button>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: "4px 8px", fontSize: "11px" }}
                          onClick={() => setQuickPurchaseId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {normalItems.length > 0 && (
        <section className="card full-width">
          <h3 style={{ marginTop: 0 }}>✓ In Stock Items ({normalItems.length})</h3>
          <table>
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Current Qty</th>
                <th>Reorder Level</th>
                <th>Unit</th>
                <th>Price</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {normalItems.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.quantity.toFixed(2)}</td>
                  <td>{item.reorderLevel.toFixed(2)}</td>
                  <td>{item.unit}</td>
                  <td>₨{item.purchasePrice.toFixed(2)}</td>
                  <td>
                    <div className="row" style={{ gap: "4px" }}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: "6px 10px", fontSize: "12px" }}
                        onClick={() => startEdit(item)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn"
                        style={{ padding: "6px 10px", fontSize: "12px", background: "#10b981" }}
                        onClick={() => startQuickPurchase(item.id)}
                      >
                        Order
                      </button>
                    </div>
                    {quickPurchaseId === item.id && (
                      <div style={{ marginTop: "8px", padding: "8px", background: "#f3f4f6", borderRadius: "6px" }}>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Qty"
                          value={quickPurchase.quantity}
                          onChange={(e) => setQuickPurchase({ ...quickPurchase, quantity: e.target.value })}
                          style={{ width: "50px", padding: "4px", marginRight: "4px" }}
                        />
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Cost"
                          value={quickPurchase.unitCost}
                          onChange={(e) => setQuickPurchase({ ...quickPurchase, unitCost: e.target.value })}
                          style={{ width: "50px", padding: "4px", marginRight: "4px" }}
                        />
                        <button
                          className="btn"
                          style={{ padding: "4px 8px", fontSize: "11px" }}
                          onClick={() => submitQuickPurchase(item.id)}
                        >
                          Save
                        </button>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: "4px 8px", fontSize: "11px" }}
                          onClick={() => setQuickPurchaseId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import LoginPage from "./pages/LoginPage";
import PurchasingPage from "./pages/PurchasingPage";
import MenuPage from "./pages/MenuPage";
import DailySalesPage from "./pages/DailySalesPage";
import InventoryPage from "./pages/InventoryPage";

function RootRedirect() {
  const { user, loading } = useAuth();

  if (loading) return <p className="loading">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to="/purchasing" replace />;
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/purchasing"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <PurchasingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <InventoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/menu"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <MenuPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/daily-sales"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <DailySalesPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Layout>
  );
}

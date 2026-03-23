import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <div className="app-shell">
      <header className="topbar">
        <h1>Restaurant Management System</h1>
        <div className="topbar-right">
          {user && <span>{user.name} ({user.role})</span>}
          {user && (
            <button onClick={logout} className="btn btn-secondary">
              Logout
            </button>
          )}
        </div>
      </header>
      {user && (
        <nav className="tabs">
          <Link className={location.pathname === "/menu" ? "active" : ""} to="/menu">
            Menu
          </Link>
          <Link className={location.pathname === "/inventory" ? "active" : ""} to="/inventory">
            Inventory
          </Link>
          <Link className={location.pathname === "/purchasing" ? "active" : ""} to="/purchasing">
            Purchasing & Billing
          </Link>
          <Link className={location.pathname === "/daily-sales" ? "active" : ""} to="/daily-sales">
            Daily Sales
          </Link>
        </nav>
      )}
      <main className="content">{children}</main>
    </div>
  );
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    try {
      const user = await login(email, password);
      navigate(user.role === "ADMIN" ? "/admin" : "/worker");
    } catch (loginError) {
      setError(loginError.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="auth-card">
      <h2>Sign in</h2>
      <p>Use seeded credentials or registered accounts.</p>
      <form onSubmit={handleSubmit} className="form-grid">
        <label>
          Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </label>
        <label>
          Password
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn" type="submit">Login</button>
      </form>
      <div className="hint">
        <div>Admin: admin@restaurant.com / admin123</div>
        <div>Worker: worker@restaurant.com / worker123</div>
      </div>
    </div>
  );
}

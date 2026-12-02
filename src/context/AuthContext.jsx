import { createContext, useContext, useEffect, useState } from "react";
import { apiFetch, setUnauthorizedHandler } from "../services/apiFetch";
import { getItem, saveItem, deleteItem } from "../utils/storage";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(true);

  const handleLogout = async () => {
    await deleteItem("user_token");
    await deleteItem("user_data");
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    let mounted = true;
    setUnauthorizedHandler(handleLogout);

    (async () => {
      try {
        const savedToken = await getItem("user_token");
        const savedUser = await getItem("user_data");

        if (!mounted) return;

        if (savedToken) {
          setToken(savedToken);
        }

        if (savedUser) {
          try {
            const parsedUser = JSON.parse(savedUser);
            if (parsedUser && typeof parsedUser === "object") {
              setUser(parsedUser);
            }
          } catch {
            await deleteItem("user_data");
          }
        }
      } catch (err) {
        console.error("Error recuperando sesión:", err);
      } finally {
        if (mounted) {
          setBooting(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const handleLogin = async ({ email, password }) => {
    setLoading(true);
    try {
      const data = await apiFetch("/auth/login", {
        method: "POST",
        body: { email, password },
      });

      const receivedToken = data?.token || data?.data?.token || null;
      const receivedUser =
        data?.user || data?.data?.user || data?.usuario || data?.data?.usuario || null;

      if (receivedToken) {
        await saveItem("user_token", String(receivedToken));
        setToken(String(receivedToken));
      }

      if (receivedUser && typeof receivedUser === "object") {
        await saveItem("user_data", JSON.stringify(receivedUser));
        setUser(receivedUser);
      }

      return receivedUser;
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (formData) => {
    setLoading(true);
    try {
      return await apiFetch("/auth/register", {
        method: "POST",
        body: { ...formData, rol: "USER" },
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        booting,
        isAuthenticated: Boolean(token),
        handleLogin,
        handleRegister,
        handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
// src/components/UsuariosTab.jsx
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  fetchMobileUsers,
  updateMobileUserRole,
} from "../services/authUsersService";

export default function UsuariosTab({
  authToken,
  isAdmin = true,
  isActive = true,
  onUnauthorized,
}) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const cargarUsuarios = useCallback(async () => {
    if (!isAdmin) {
      setErrorMsg("403 · Acceso restringido (requiere rol ADMIN).");
      return;
    }
    setLoading(true);
    setErrorMsg("");
    try {
      const list = await fetchMobileUsers(authToken);
      setUsers(list);
    } catch (err) {
      const status = Number(err?.status || 0);
      if (status === 401) {
        setErrorMsg("401 · Sesión expirada o token faltante.");
        onUnauthorized?.();
      } else if (status === 403) {
        setErrorMsg("403 · Acceso restringido (requiere rol ADMIN).");
      } else {
        setErrorMsg(err?.message || "No se pudieron cargar los usuarios.");
      }
    } finally {
      setLoading(false);
    }
  }, [authToken, isAdmin, onUnauthorized]);

  useEffect(() => {
    if (isActive) {
      cargarUsuarios();
    }
  }, [isActive, cargarUsuarios]);

  const handleChangeRole = async (targetUser, nuevoRol) => {
    if (!isAdmin) {
      setErrorMsg("403 · Acceso restringido.");
      return;
    }
    const idTarget = targetUser?.id ?? targetUser?._id;
    if (idTarget === undefined || idTarget === null) {
      setErrorMsg("No se encontró el ID del usuario.");
      return;
    }

    setErrorMsg("");
    setStatusMsg("");
    setUpdatingId(idTarget);

    try {
      const res = await updateMobileUserRole(idTarget, nuevoRol, authToken);
      setUsers((prev) =>
        prev.map((u) => {
          const uid = u?.id ?? u?._id;
          return uid === idTarget
            ? { ...(res?.user || u), rol: nuevoRol, role: nuevoRol }
            : u;
        })
      );
      setStatusMsg(res?.message || `Rol actualizado a ${nuevoRol}.`);
    } catch (err) {
      const status = Number(err?.status || 0);
      if (status === 401) {
        setErrorMsg("401 · Sesión expirada o token faltante.");
        onUnauthorized?.();
      } else if (status === 403) {
        setErrorMsg("403 · Acceso restringido (requiere rol ADMIN).");
      } else {
        setErrorMsg(err?.message || "Error al actualizar el rol.");
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const filtrados = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const texto = `${u?.nombre || ""} ${u?.name || ""} ${
      u?.matricula || ""
    } ${u?.email || ""}`.toLowerCase();
    return texto.includes(q);
  });

  if (!isAdmin) {
    return (
      <View style={styles.card}>
        <Text style={styles.errorText}>403 · Acceso restringido</Text>
        <Text style={styles.mutedText}>
          Solo los usuarios con rol ADMIN pueden ver y administrar usuarios.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Nombre o matrícula"
        placeholderTextColor="#9CA3AF"
        style={styles.searchInput}
      />

      {statusMsg ? (
        <View style={styles.successBox}>
          <Text style={styles.successText}>{statusMsg}</Text>
        </View>
      ) : null}

      {errorMsg ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.card}>
          <ActivityIndicator size="small" color="#1E3A8A" />
          <Text style={styles.mutedText}>Cargando usuarios...</Text>
        </View>
      ) : filtrados.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.emptyText}>No se encontraron usuarios.</Text>
        </View>
      ) : (
        <FlatList
          data={filtrados}
          keyExtractor={(item, index) =>
            String(item?.id ?? item?._id ?? item?.matricula ?? index)
          }
          refreshing={loading}
          onRefresh={cargarUsuarios}
          contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
          renderItem={({ item }) => {
            const uid = item?.id ?? item?._id;
            const nombre = item?.nombre || item?.name || "Usuario";
            const matricula = item?.matricula || "—";
            const correo = item?.email || "—";
            const activo = item?.activo !== false;
            const rolActual = String(item?.rol || item?.role || "USER").toUpperCase();
            const isUpdating = updatingId === uid;

            return (
              <View style={styles.userCard}>
                <View style={styles.userHeader}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {nombre.slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.userName}>{nombre}</Text>
                    <Text style={styles.userMeta}>
                      {matricula} · {correo}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.badge,
                      activo ? styles.badgeActive : styles.badgeInactive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        activo ? styles.badgeTextActive : styles.badgeTextInactive,
                      ]}
                    >
                      {activo ? "● Activo" : "○ Inactivo"}
                    </Text>
                  </View>
                </View>

                <View style={styles.roleRow}>
                  {["USER", "ADMIN"].map((r) => {
                    const selected = rolActual === r;
                    return (
                      <TouchableOpacity
                        key={r}
                        disabled={selected || isUpdating}
                        onPress={() => handleChangeRole(item, r)}
                        style={[
                          styles.roleBtn,
                          selected && styles.roleBtnSelected,
                          isUpdating && { opacity: 0.6 },
                        ]}
                      >
                        <Text
                          style={[
                            styles.roleBtnText,
                            selected && styles.roleBtnTextSelected,
                          ]}
                        >
                          {r}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 12 },
  searchInput: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    fontSize: 14,
    color: "#111827",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyText: { fontSize: 14, color: "#4B5563" },
  mutedText: { fontSize: 13, color: "#6B7280", textAlign: "center" },
  userCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 14,
    gap: 12,
  },
  userHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#1E3A8A", fontWeight: "700", fontSize: 12 },
  userName: { fontSize: 15, fontWeight: "700", color: "#111827" },
  userMeta: { fontSize: 12.5, color: "#6B7280", marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  badgeActive: { backgroundColor: "#DCFCE7" },
  badgeInactive: { backgroundColor: "#F3F4F6" },
  badgeText: { fontSize: 11.5, fontWeight: "700" },
  badgeTextActive: { color: "#15803D" },
  badgeTextInactive: { color: "#4B5563" },
  roleRow: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
  roleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
  },
  roleBtnSelected: {
    backgroundColor: "#1E3A8A",
    borderColor: "#1E3A8A",
  },
  roleBtnText: { fontSize: 12, fontWeight: "700", color: "#111827" },
  roleBtnTextSelected: { color: "#FFFFFF" },
  successBox: {
    backgroundColor: "#DCFCE7",
    padding: 10,
    borderRadius: 8,
  },
  successText: { color: "#15803D", fontWeight: "600", fontSize: 13 },
  errorBox: {
    backgroundColor: "#FEE2E2",
    padding: 10,
    borderRadius: 8,
  },
  errorText: { color: "#B91C1C", fontWeight: "700", fontSize: 13 },
});
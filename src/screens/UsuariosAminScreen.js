// src/screens/UsuariosAdminScreen.jsx
import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  Image,
  ActivityIndicator,
  StyleSheet,
  SafeAreaView,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { getUsers, updateUserRole } from "../services/usersService";
import { handleSecurityError } from "../utils/securityError";
import usuarioIcon from "../assets/usuario.png";
import buscadorIcon from "../assets/buscador.png";
import BottomNavBar from "../components/BottomNavBar";

function esRolAdmin(user) {
  if (!user) return false;
  const singleRole = user?.rol ?? user?.role ?? user?.tipoUsuario ?? "";
  if (typeof singleRole === "string" && singleRole.trim().toUpperCase() === "ADMIN") {
    return true;
  }
  if (Array.isArray(user?.roles)) {
    return user.roles.some((r) => {
      const val =
        typeof r === "string" ? r : r?.nombre || r?.name || r?.rol || r?.role || "";
      return String(val).trim().toUpperCase() === "ADMIN";
    });
  }
  return false;
}

export default function UsuariosAdminScreen({ navigation }) {
  const { user, token, accessToken, handleLogout } = useAuth();
  const authToken = token || accessToken || user?.token || user?.accessToken || "";
  const esAdmin = esRolAdmin(user);

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingRoleId, setUpdatingRoleId] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const nombreUsuario =
    user?.nombre ||
    user?.name ||
    (user?.email ? user.email.split("@")[0] : "Admin equipo-a2");

  const matriculaUsuario =
    user?.matricula ||
    user?.codigo ||
    (user?.email ? user.email.toUpperCase() : "ADMIN-EQUIPO-A2");

  const manejarErrorSeguridad = async (err) => {
    const result = await handleSecurityError(err, {
      onUnauthorized: async () => {
        await handleLogout?.();
        navigation?.navigate?.("Login");
      },
    });
    setErrorMsg(result.message);
  };

  const cargarUsuarios = async () => {
    if (!esAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg("");
    try {
      const lista = await getUsers(authToken);
      setUsers(Array.isArray(lista) ? lista : []);
    } catch (err) {
      await manejarErrorSeguridad(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, [esAdmin, authToken]);

  const usuariosFiltrados = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const texto = `${u?.nombre || ""} ${u?.name || ""} ${u?.matricula || ""} ${u?.codigo || ""} ${u?.email || ""}`.toLowerCase();
      return texto.includes(q);
    });
  }, [users, search]);

  const handleCambiarRol = async (targetUser, nuevoRol) => {
    const targetId = targetUser?.id ?? targetUser?._id ?? targetUser?.usuarioId;
    if (!targetId || !esAdmin) return;

    setUpdatingRoleId(targetId);
    setErrorMsg("");
    setStatusMsg("");
    try {
      await updateUserRole(targetId, { rol: nuevoRol, role: nuevoRol }, authToken);
      setUsers((prev) =>
        prev.map((u) => {
          const id = u?.id ?? u?._id ?? u?.usuarioId;
          return id === targetId ? { ...u, rol: nuevoRol, role: nuevoRol } : u;
        })
      );
      setStatusMsg(`Rol actualizado a ${nuevoRol}.`);
    } catch (err) {
      await manejarErrorSeguridad(err);
    } finally {
      setUpdatingRoleId(null);
    }
  };

  if (!esAdmin) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.forbiddenCard}>
            <Text style={styles.forbiddenCode}>403 · Acceso restringido</Text>
            <Text style={styles.forbiddenTitle}>Solo para administradores</Text>
            <Text style={styles.forbiddenDesc}>
              Tu cuenta actual no tiene permisos para administrar usuarios.
            </Text>
            <Pressable
              onPress={() => navigation?.navigate?.("Catalogo")}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Volver al catálogo</Text>
            </Pressable>
          </View>
          <BottomNavBar activeRoute="Usuarios" navigation={navigation} />
        </View>
      </SafeAreaView>
    );
  }

  const renderUsuario = ({ item, index }) => {
    const uid = item?.id ?? item?._id ?? item?.usuarioId ?? index;
    const nombre = item?.nombre || item?.name || "Usuario";
    const matricula = item?.matricula || item?.codigo || item?.email || "—";
    const rolUser = String(item?.rol || item?.role || "USER").toUpperCase();
    const activo =
      item?.activo !== false &&
      String(item?.estado || "").toUpperCase() !== "INACTIVO";

    const iniciales = nombre
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("");

    return (
      <View style={styles.card}>
        <View style={styles.userRowHeader}>
          <View style={styles.userInfoLeft}>
            <View style={styles.initialsCircle}>
              <Text style={styles.initialsText}>{iniciales || "U"}</Text>
            </View>
            <View style={styles.userTextCol}>
              <Text style={styles.userItemName} numberOfLines={1}>
                {nombre}
              </Text>
              <Text style={styles.userItemSub} numberOfLines={1}>
                {matricula}
              </Text>
            </View>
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

        <View style={styles.roleSwitchRow}>
          <Text style={styles.roleLabel}>Rol</Text>
          <View style={styles.roleButtonsGroup}>
            {["USER", "ADMIN"].map((r) => {
              const selectedRole = rolUser === r;
              return (
                <Pressable
                  key={r}
                  disabled={updatingRoleId === uid || selectedRole}
                  onPress={() => handleCambiarRol(item, r)}
                  style={[
                    styles.rolePill,
                    selectedRole && styles.rolePillSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.rolePillText,
                      selectedRole && styles.rolePillTextSelected,
                    ]}
                  >
                    {r}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.topBar}>
          <Text style={styles.headerTitle}>Usuarios</Text>

          <View style={styles.topUserAnchor}>
            <Pressable
              onPress={() => setMenuOpen((prev) => !prev)}
              style={styles.topUserBox}
            >
              <View style={styles.topUserTextCol}>
                <Text style={styles.topWelcome}>ADMIN</Text>
                <Text style={styles.topUserName} numberOfLines={1}>
                  {nombreUsuario}
                </Text>
                <Text style={styles.topUserSub} numberOfLines={1}>
                  {matriculaUsuario}
                </Text>
              </View>

              <View style={styles.topAvatarBox}>
                <Image
                  source={usuarioIcon}
                  style={styles.topAvatarImg}
                  resizeMode="contain"
                />
              </View>

              <Text style={styles.topChevron}>{menuOpen ? "▴" : "▾"}</Text>
            </Pressable>

            {menuOpen && (
              <View style={styles.topDropdown}>
                <Pressable
                  onPress={async () => {
                    setMenuOpen(false);
                    await handleLogout();
                  }}
                  style={styles.topLogoutBtn}
                >
                  <Text style={styles.topLogoutText}>Salir</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>

        <View style={styles.searchBox}>
          <Image
            source={buscadorIcon}
            style={styles.searchIcon}
            resizeMode="contain"
          />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Nombre o matrícula"
            placeholderTextColor="#9CA3AF"
            style={styles.searchInput}
          />
        </View>

        {statusMsg ? (
          <View style={styles.successBanner}>
            <Text style={styles.successText}>{statusMsg}</Text>
          </View>
        ) : null}

        {errorMsg ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#1E3A8A"
            style={{ marginTop: 24 }}
          />
        ) : (
          <FlatList
            data={usuariosFiltrados}
            keyExtractor={(item, idx) =>
              String(item?.id ?? item?._id ?? item?.usuarioId ?? idx)
            }
            renderItem={renderUsuario}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.card}>
                <Text style={styles.emptyText}>No se encontraron usuarios.</Text>
              </View>
            }
          />
        )}

        <BottomNavBar activeRoute="Usuarios" navigation={navigation} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F6F7FB",
  },
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E3E6EE",
    paddingHorizontal: 16,
    paddingVertical: 10,
    zIndex: 20,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  topUserAnchor: {
    position: "relative",
  },
  topUserBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3E6EE",
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 10,
    gap: 8,
  },
  topUserTextCol: {
    alignItems: "flex-end",
    maxWidth: 160,
  },
  topWelcome: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#1E3A8A",
  },
  topUserName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
  },
  topUserSub: {
    fontSize: 10.5,
    color: "#4B5563",
  },
  topAvatarBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: "#EEF2FF",
    borderWidth: 1,
    borderColor: "#C7D2FE",
    alignItems: "center",
    justifyContent: "center",
  },
  topAvatarImg: {
    width: 20,
    height: 20,
  },
  topChevron: {
    fontSize: 12,
    color: "#4B5563",
  },
  topDropdown: {
    position: "absolute",
    top: "100%",
    right: 0,
    marginTop: 6,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3E6EE",
    borderRadius: 10,
    padding: 8,
    minWidth: 110,
    zIndex: 30,
    elevation: 5,
  },
  topLogoutBtn: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: "#FDE8E8",
    alignItems: "center",
    justifyContent: "center",
  },
  topLogoutText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#B91C1C",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 42,
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3E6EE",
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchIcon: {
    width: 18,
    height: 18,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3E6EE",
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  userRowHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  userInfoLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  userTextCol: {
    flex: 1,
  },
  initialsCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
  },
  initialsText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#1E3A8A",
  },
  userItemName: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#111827",
  },
  userItemSub: {
    fontSize: 12,
    color: "#6B7280",
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeActive: {
    backgroundColor: "#DCFCE7",
  },
  badgeInactive: {
    backgroundColor: "#F3F4F6",
  },
  badgeText: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  badgeTextActive: {
    color: "#15803D",
  },
  badgeTextInactive: {
    color: "#4B5563",
  },
  roleSwitchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  roleLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4B5563",
  },
  roleButtonsGroup: {
    flexDirection: "row",
    gap: 6,
  },
  rolePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E3E6EE",
    backgroundColor: "#F9FAFB",
  },
  rolePillSelected: {
    backgroundColor: "#111827",
    borderColor: "#111827",
  },
  rolePillText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  rolePillTextSelected: {
    color: "#FFFFFF",
  },
  successBanner: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: "#DCFCE7",
    borderRadius: 10,
    padding: 10,
  },
  successText: {
    color: "#15803D",
    fontSize: 13,
    fontWeight: "600",
  },
  errorBanner: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: "#FDE8E8",
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    color: "#B91C1C",
    fontSize: 13,
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 13.5,
    color: "#4B5563",
    textAlign: "center",
  },
  forbiddenCard: {
    margin: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3E6EE",
    borderRadius: 14,
    padding: 20,
    gap: 10,
  },
  forbiddenCode: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#B91C1C",
  },
  forbiddenTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  forbiddenDesc: {
    fontSize: 13.5,
    color: "#4B5563",
  },
  primaryBtn: {
    height: 42,
    borderRadius: 10,
    backgroundColor: "#1E3A8A",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});
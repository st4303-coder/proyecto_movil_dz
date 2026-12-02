import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Image,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { createBook } from "../services/booksService";
import { getAllLoans, returnLoan } from "../services/loansService";
import {
  getUsers,
  updateUserRole,
  updateUserStatus,
} from "../services/usersService";
import { handleSecurityError } from "../utils/securityError";
import usuarioIcon from "../assets/usuario.png";
import BottomNavBar from "../components/BottomNavBar";

const TABS = ["Libros", "Préstamos", "Usuarios"];
const CATEGORIAS_FORM = [
  "Matemáticas",
  "Computación",
  "Física",
  "Ingeniería",
  "Química",
  "Software",
];

function esRolAdmin(user) {
  if (!user) return false;
  const singleRole = user?.rol ?? user?.role ?? user?.tipoUsuario ?? "";
  if (
    typeof singleRole === "string" &&
    singleRole.trim().toUpperCase() === "ADMIN"
  ) {
    return true;
  }
  if (Array.isArray(user?.roles)) {
    return user.roles.some((r) => {
      const val =
        typeof r === "string"
          ? r
          : r?.nombre || r?.name || r?.rol || r?.role || "";
      return String(val).trim().toUpperCase() === "ADMIN";
    });
  }
  return false;
}

export default function PanelAdminScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { user, token, accessToken, handleLogout } = useAuth();
  const authToken =
    token || accessToken || user?.token || user?.accessToken || "";

  const rolActual = String(
    user?.rol ||
      user?.role ||
      user?.tipoUsuario ||
      (Array.isArray(user?.roles) ? user.roles[0] : "") ||
      "USER"
  ).toUpperCase();
  const esAdmin = esRolAdmin(user);

  const [activeTab, setActiveTab] = useState(
    route?.params?.initialTab || "Libros"
  );
  const [menuOpen, setMenuOpen] = useState(false);

  const [isbn, setIsbn] = useState("");
  const [titulo, setTitulo] = useState("");
  const [autor, setAutor] = useState("");
  const [categoria, setCategoria] = useState("Computación");
  const [stockTotal, setStockTotal] = useState("1");
  const [savingBook, setSavingBook] = useState(false);

  const [loans, setLoans] = useState([]);
  const [observaciones, setObservaciones] = useState({});
  const [returningId, setReturningId] = useState(null);

  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [updatingRoleId, setUpdatingRoleId] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const [loadingTab, setLoadingTab] = useState(false);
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

  useEffect(() => {
    if (route?.params?.initialTab) {
      setActiveTab(route.params.initialTab);
    }
  }, [route?.params?.initialTab]);

  const manejarErrorSeguridad = async (err) => {
    const result = await handleSecurityError(err, {
      onUnauthorized: async () => {
        await handleLogout?.();
        navigation?.navigate?.("Login");
      },
    });
    setErrorMsg(result.message);
  };

  const cargarDatosTab = async (tabActual = activeTab) => {
    if (!esAdmin) return;
    setLoadingTab(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      if (tabActual === "Préstamos" && typeof getAllLoans === "function") {
        const data = await getAllLoans();
        const lista = Array.isArray(data)
          ? data
          : data?.loans || data?.data || [];
        setLoans(lista);
      } else if (tabActual === "Usuarios" && typeof getUsers === "function") {
        const lista = await getUsers(authToken);
        setUsers(Array.isArray(lista) ? lista : []);
      }
    } catch (err) {
      await manejarErrorSeguridad(err);
    } finally {
      setLoadingTab(false);
    }
  };

  useEffect(() => {
    if (esAdmin && (activeTab === "Préstamos" || activeTab === "Usuarios")) {
      cargarDatosTab(activeTab);
    }
  }, [activeTab, esAdmin, authToken]);

  const handleGuardarLibro = async () => {
    Keyboard.dismiss();
    setErrorMsg("");
    setStatusMsg("");

    const stockNum = Number(stockTotal);
    if (
      !isbn.trim() ||
      !titulo.trim() ||
      !autor.trim() ||
      !stockNum ||
      stockNum < 1
    ) {
      setErrorMsg(
        "Completa ISBN, título, autor y un stock total válido (mínimo 1)."
      );
      return;
    }

    setSavingBook(true);
    try {
      await createBook({
        isbn: isbn.trim(),
        titulo: titulo.trim(),
        autor: autor.trim(),
        categoria,
        stockTotal: stockNum,
      });
      setIsbn("");
      setTitulo("");
      setAutor("");
      setStockTotal("1");
      setStatusMsg("Libro guardado correctamente en el catálogo.");
    } catch (err) {
      await manejarErrorSeguridad(err);
    } finally {
      setSavingBook(false);
    }
  };

  const handleRegistrarDevolucion = async (loan) => {
    const loanId =
      loan?.loanId ?? loan?.id ?? loan?._id ?? loan?.prestamoId;
    if (!loanId) return;

    setReturningId(loanId);
    setErrorMsg("");
    setStatusMsg("");
    try {
      await returnLoan(loanId, {
        observaciones: observaciones[loanId] || "",
      });
      setStatusMsg("Devolución registrada y ejemplar liberado.");
      await cargarDatosTab("Préstamos");
    } catch (err) {
      await manejarErrorSeguridad(err);
    } finally {
      setReturningId(null);
    }
  };

  const handleCambiarRol = async (targetUser, nuevoRol) => {
    const targetId =
      targetUser?.id ?? targetUser?._id ?? targetUser?.usuarioId;
    if (!targetId) return;

    setUpdatingRoleId(targetId);
    setErrorMsg("");
    setStatusMsg("");
    try {
      await updateUserRole(
        targetId,
        { rol: nuevoRol, role: nuevoRol },
        authToken
      );
      setUsers((prev) =>
        prev.map((u) => {
          const id = u?.id ?? u?._id ?? u?.usuarioId;
          return id === targetId
            ? { ...u, rol: nuevoRol, role: nuevoRol }
            : u;
        })
      );
      setStatusMsg(`Rol actualizado a ${nuevoRol}.`);
    } catch (err) {
      await manejarErrorSeguridad(err);
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleToggleEstado = async (targetUser, estaActivoActual) => {
    const targetId =
      targetUser?.id ?? targetUser?._id ?? targetUser?.usuarioId;
    if (targetId === undefined || targetId === null) return;

    const nuevoActivo = !estaActivoActual;
    setUpdatingStatusId(targetId);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await updateUserStatus(targetId, nuevoActivo);
      setUsers((prev) =>
        prev.map((u) => {
          const id = u?.id ?? u?._id ?? u?.usuarioId;
          return id === targetId
            ? {
                ...u,
                activo: nuevoActivo,
                estado: nuevoActivo ? "ACTIVO" : "INACTIVO",
              }
            : u;
        })
      );
      setStatusMsg(
        res?.message ||
          (nuevoActivo ? "Usuario activado." : "Usuario inactivado.")
      );
    } catch (err) {
      await manejarErrorSeguridad(err);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const usuariosFiltrados = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    const texto = `${u?.nombre || ""} ${u?.name || ""} ${
      u?.matricula || ""
    } ${u?.email || ""}`.toLowerCase();
    return texto.includes(q);
  });

  if (!esAdmin) {
    return (
      <View style={[styles.safeArea, { paddingTop: insets.top }]}>
        <View style={styles.container}>
          <View style={styles.forbiddenCard}>
            <Text style={styles.forbiddenCode}>403 · Acceso restringido</Text>
            <Text style={styles.forbiddenTitle}>Solo para administradores</Text>
            <Text style={styles.forbiddenDesc}>
              Tu cuenta actual ({rolActual}) no tiene permisos para acceder al
              panel de administración.
            </Text>
            <Pressable
              onPress={() => navigation?.navigate?.("Catalogo")}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Volver al catálogo</Text>
            </Pressable>
          </View>
          <BottomNavBar
            activeRoute="PanelAdmin"
            activeAdminTab={activeTab}
            navigation={navigation}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.topBar}>
          <Text style={styles.panelHeaderTitle}>Panel</Text>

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

        <View style={styles.tabsRow}>
          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => {
                  Keyboard.dismiss();
                  setActiveTab(tab);
                }}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Text
                  style={[styles.tabBtnText, active && styles.tabBtnTextActive]}
                >
                  {tab}
                </Text>
              </Pressable>
            );
          })}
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

        <ScrollView
          style={styles.scrollFlex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator
        >
          {/* PESTAÑA 1: LIBROS (ALTA) */}
          {activeTab === "Libros" && (
            <View style={styles.card}>
              <Text style={styles.fieldLabel}>ISBN</Text>
              <TextInput
                value={isbn}
                onChangeText={setIsbn}
                placeholder="978-..."
                placeholderTextColor="#9CA3AF"
                returnKeyType="next"
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Título</Text>
              <TextInput
                value={titulo}
                onChangeText={setTitulo}
                placeholder="Título del libro"
                placeholderTextColor="#9CA3AF"
                returnKeyType="next"
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Autor</Text>
              <TextInput
                value={autor}
                onChangeText={setAutor}
                placeholder="Nombre del autor"
                placeholderTextColor="#9CA3AF"
                returnKeyType="next"
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Categoría</Text>
              <View style={styles.catSelectorRow}>
                {CATEGORIAS_FORM.map((cat) => {
                  const selected = categoria === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => {
                        Keyboard.dismiss();
                        setCategoria(cat);
                      }}
                      style={[
                        styles.miniChip,
                        selected && styles.miniChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.miniChipText,
                          selected && styles.miniChipTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Stock total</Text>
              <TextInput
                value={stockTotal}
                onChangeText={setStockTotal}
                keyboardType="numeric"
                placeholder="1"
                placeholderTextColor="#9CA3AF"
                returnKeyType="done"
                onSubmitEditing={handleGuardarLibro}
                style={styles.input}
              />

              <Pressable
                disabled={savingBook}
                onPress={handleGuardarLibro}
                style={[styles.primaryBtn, savingBook && styles.btnDisabled]}
              >
                <Text style={styles.primaryBtnText}>
                  {savingBook ? "Guardando..." : "Guardar libro"}
                </Text>
              </Pressable>
            </View>
          )}

          {/* PESTAÑA 2: PRÉSTAMOS (DEVOLUCIONES / LIBERACIONES) */}
          {activeTab === "Préstamos" && (
            <>
              {loadingTab ? (
                <ActivityIndicator size="large" color="#1E3A8A" />
              ) : loans.length === 0 ? (
                <View style={styles.card}>
                  <Text style={styles.emptyText}>
                    No hay préstamos registrados.
                  </Text>
                </View>
              ) : (
                loans.map((loan, idx) => {
                  const loanId =
                    loan?.loanId ??
                    loan?.id ??
                    loan?._id ??
                    loan?.prestamoId ??
                    idx;
                  const estadoRaw = String(
                    loan?.estatus || loan?.estado || loan?.status || "PRESTADO"
                  ).toUpperCase();
                  const devuelto = estadoRaw.includes("DEVU");
                  const tituloLibro =
                    typeof loan?.libro === "string"
                      ? loan.libro
                      : loan?.libro?.titulo ||
                        loan?.libroTitulo ||
                        loan?.titulo ||
                        "Libro";
                  const solicitante =
                    typeof loan?.usuario === "string"
                      ? loan.usuario
                      : loan?.usuario?.nombre ||
                        loan?.usuarioNombre ||
                        loan?.matricula ||
                        "Alumno";
                  const fechaLimite =
                    loan?.fechaDevolucionEstimada ||
                    loan?.fechaLimite ||
                    loan?.fechaDevolucionLimite ||
                    loan?.dueDate ||
                    "—";

                  return (
                    <View key={String(loanId)} style={styles.card}>
                      <Text style={styles.loanTitle}>{tituloLibro}</Text>
                      <Text style={styles.loanMeta}>
                        {solicitante} · Límite {fechaLimite}
                      </Text>

                      <View
                        style={[
                          styles.badge,
                          devuelto ? styles.badgeReturned : styles.badgePending,
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            devuelto
                              ? styles.badgeTextReturned
                              : styles.badgeTextPending,
                          ]}
                        >
                          {devuelto ? "Devuelto" : "Prestado"}
                        </Text>
                      </View>

                      {!devuelto && (
                        <>
                          <TextInput
                            value={observaciones[loanId] || ""}
                            onChangeText={(txt) =>
                              setObservaciones((prev) => ({
                                ...prev,
                                [loanId]: txt,
                              }))
                            }
                            placeholder="Observaciones..."
                            placeholderTextColor="#9CA3AF"
                            style={[styles.input, styles.obsInput]}
                          />

                          <Pressable
                            disabled={returningId === loanId}
                            onPress={() => handleRegistrarDevolucion(loan)}
                            style={styles.primaryBtn}
                          >
                            <Text style={styles.primaryBtnText}>
                              {returningId === loanId
                                ? "Registrando..."
                                : "Registrar devolución"}
                            </Text>
                          </Pressable>
                        </>
                      )}
                    </View>
                  );
                })
              )}
            </>
          )}

          {/* PESTAÑA 3: USUARIOS (GESTIÓN DE ROLES Y ESTADO) */}
          {activeTab === "Usuarios" && (
            <>
              <TextInput
                value={userSearch}
                onChangeText={setUserSearch}
                placeholder="Nombre o matrícula"
                placeholderTextColor="#9CA3AF"
                style={styles.input}
              />

              {loadingTab ? (
                <ActivityIndicator size="large" color="#1E3A8A" />
              ) : usuariosFiltrados.length === 0 ? (
                <View style={styles.card}>
                  <Text style={styles.emptyText}>
                    No se encontraron usuarios.
                  </Text>
                </View>
              ) : (
                usuariosFiltrados.map((u, idx) => {
                  const uid = u?.id ?? u?._id ?? u?.usuarioId ?? idx;
                  const nombre = u?.nombre || u?.name || "Usuario";
                  const matricula =
                    u?.matricula || u?.codigo || u?.email || "—";
                  const rolUser = String(
                    u?.rol || u?.role || "USER"
                  ).toUpperCase();
                  const activo =
                    u?.activo !== false &&
                    String(u?.estado || "").toUpperCase() !== "INACTIVO";
                  const isBusyStatus = updatingStatusId === uid;

                  return (
                    <View key={String(uid)} style={styles.card}>
                      <View style={styles.userRowHeader}>
                        <View style={styles.userInfoLeft}>
                          <View style={styles.initialsCircle}>
                            <Text style={styles.initialsText}>
                              {nombre.slice(0, 2).toUpperCase()}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.userItemName}>{nombre}</Text>
                            <Text style={styles.userItemSub}>{matricula}</Text>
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
                              activo
                                ? styles.badgeTextActive
                                : styles.badgeTextInactive,
                            ]}
                          >
                            {activo ? "● Activo" : "○ Inactivo"}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.roleSwitchRow}>
                        <Pressable
                          disabled={isBusyStatus}
                          onPress={() => handleToggleEstado(u, activo)}
                          style={[
                            styles.statusToggleBtn,
                            activo
                              ? styles.deactivateBtn
                              : styles.activateBtn,
                            isBusyStatus && styles.btnDisabled,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusToggleText,
                              activo
                                ? styles.deactivateText
                                : styles.activateText,
                            ]}
                          >
                            {isBusyStatus
                              ? "Actualizando..."
                              : activo
                              ? "Inactivar"
                              : "Activar"}
                          </Text>
                        </Pressable>

                        <View style={styles.roleButtonsGroup}>
                          {["USER", "ADMIN"].map((r) => {
                            const selectedRole = rolUser === r;
                            return (
                              <Pressable
                                key={r}
                                disabled={
                                  updatingRoleId === uid || selectedRole
                                }
                                onPress={() => handleCambiarRol(u, r)}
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
                })
              )}
            </>
          )}
        </ScrollView>

        <BottomNavBar
          activeRoute="PanelAdmin"
          activeAdminTab={activeTab}
          navigation={navigation}
        />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
    backgroundColor: "#F6F7FB",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E3E6EE",
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    zIndex: 20,
  },
  panelHeaderTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  topUserAnchor: {
    position: "relative",
    flexShrink: 1,
    maxWidth: "78%",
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
    minWidth: 0,
  },
  topUserTextCol: {
    alignItems: "flex-end",
    flexShrink: 1,
    minWidth: 0,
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
    flexShrink: 0,
  },
  topAvatarImg: {
    width: 20,
    height: 20,
  },
  topChevron: {
    fontSize: 12,
    color: "#4B5563",
    flexShrink: 0,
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
    height: 36,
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
  tabsRow: {
    flexDirection: "row",
    backgroundColor: "#EEF2FF",
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 10,
    padding: 4,
    borderRadius: 12,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBtnActive: {
    backgroundColor: "#FFFFFF",
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4B5563",
  },
  tabBtnTextActive: {
    color: "#111827",
    fontWeight: "700",
  },
  scrollFlex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 140,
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
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111827",
    marginTop: 4,
  },
  input: {
    minHeight: 44,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3E6EE",
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#111827",
  },
  obsInput: {
    marginTop: 8,
  },
  catSelectorRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginVertical: 4,
  },
  miniChip: {
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E3E6EE",
    backgroundColor: "#F9FAFB",
    alignItems: "center",
    justifyContent: "center",
  },
  miniChipActive: {
    backgroundColor: "#1E3A8A",
    borderColor: "#1E3A8A",
  },
  miniChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },
  miniChipTextActive: {
    color: "#FFFFFF",
  },
  primaryBtn: {
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: "#1E3A8A",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    paddingHorizontal: 14,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  loanTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  loanMeta: {
    fontSize: 13,
    color: "#4B5563",
  },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 4,
  },
  badgePending: {
    backgroundColor: "#FEF3C7",
  },
  badgeReturned: {
    backgroundColor: "#DCFCE7",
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
  badgeTextPending: {
    color: "#92400E",
  },
  badgeTextReturned: {
    color: "#15803D",
  },
  badgeTextActive: {
    color: "#15803D",
  },
  badgeTextInactive: {
    color: "#4B5563",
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
  roleSwitchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    gap: 8,
  },
  statusToggleBtn: {
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  deactivateBtn: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  activateBtn: {
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
  },
  statusToggleText: {
    fontSize: 12,
    fontWeight: "700",
  },
  deactivateText: {
    color: "#B91C1C",
  },
  activateText: {
    color: "#15803D",
  },
  roleButtonsGroup: {
    flexDirection: "row",
    gap: 6,
  },
  rolePill: {
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E3E6EE",
    backgroundColor: "#F9FAFB",
    alignItems: "center",
    justifyContent: "center",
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
});
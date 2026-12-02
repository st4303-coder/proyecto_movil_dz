import { View, Text, Pressable, Image, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import catalogoIcon from "../assets/folleto.png";
import prestamosIcon from "../assets/libro.png";
import panelIcon from "../assets/panel.png";
import usuarioIcon from "../assets/usuario2.png";

function esRolAdmin(user) {
  if (!user) return false;
  const r = user?.rol ?? user?.role ?? user?.tipoUsuario ?? "";
  if (typeof r === "string" && r.trim().toUpperCase() === "ADMIN") return true;
  if (Array.isArray(user?.roles)) {
    return user.roles.some(
      (item) =>
        String(typeof item === "string" ? item : item?.rol || item?.role || "")
          .trim()
          .toUpperCase() === "ADMIN"
    );
  }
  return false;
}

export default function BottomNavBar({
  activeRoute = "Catalogo",
  activeAdminTab = "Libros",
  navigation,
}) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const isAdmin = esRolAdmin(user);

  const goToCatalogo = () => {
    if (activeRoute === "Catalogo") return;
    navigation?.navigate?.("Catalogo");
  };

  const goToMisPrestamos = () => {
    if (activeRoute === "MisPrestamos") return;
    navigation?.navigate?.("MisPrestamos");
  };

  const goToPanelTab = (tabName) => {
    if (!isAdmin) {
      navigation?.navigate?.("Catalogo");
      return;
    }
    navigation?.navigate?.("PanelAdmin", { initialTab: tabName });
  };

  const panelActive = activeRoute === "PanelAdmin" && activeAdminTab !== "Usuarios";
  const usuariosActive = activeRoute === "PanelAdmin" && activeAdminTab === "Usuarios";

  return (
    <View
      style={[
        styles.bottomNavBar,
        { paddingBottom: Math.max(insets.bottom, 10) },
      ]}
    >
      <Pressable
        onPress={goToCatalogo}
        style={styles.bottomNavItem}
        accessibilityLabel="Ir a Catálogo"
      >
        <Image
          source={catalogoIcon}
          style={[
            styles.bottomNavIcon,
            activeRoute !== "Catalogo" && styles.bottomNavIconInactive,
          ]}
          resizeMode="contain"
        />
        <Text
          style={[
            styles.bottomNavLabel,
            activeRoute === "Catalogo" && styles.bottomNavLabelActive,
          ]}
        >
          Catálogo
        </Text>
      </Pressable>

      {isAdmin ? (
        <>
          <Pressable
            onPress={() => goToPanelTab("Libros")}
            style={styles.bottomNavItem}
            accessibilityLabel="Ir a Panel de administración"
          >
            <Image
              source={panelIcon}
              style={[
                styles.bottomNavIcon,
                !panelActive && styles.bottomNavIconInactive,
              ]}
              resizeMode="contain"
            />
            <Text
              style={[
                styles.bottomNavLabel,
                panelActive && styles.bottomNavLabelActive,
              ]}
            >
              Panel
            </Text>
          </Pressable>

          <Pressable
            onPress={() => goToPanelTab("Usuarios")}
            style={styles.bottomNavItem}
            accessibilityLabel="Ir a gestión de Usuarios"
          >
            <Image
              source={usuarioIcon}
              style={[
                styles.bottomNavIcon,
                !usuariosActive && styles.bottomNavIconInactive,
              ]}
              resizeMode="contain"
            />
            <Text
              style={[
                styles.bottomNavLabel,
                usuariosActive && styles.bottomNavLabelActive,
              ]}
            >
              Usuarios
            </Text>
          </Pressable>
        </>
      ) : (
        <Pressable
          onPress={goToMisPrestamos}
          style={styles.bottomNavItem}
          accessibilityLabel="Ir a Mis préstamos"
        >
          <Image
            source={prestamosIcon}
            style={[
              styles.bottomNavIcon,
              activeRoute !== "MisPrestamos" && styles.bottomNavIconInactive,
            ]}
            resizeMode="contain"
          />
          <Text
            style={[
              styles.bottomNavLabel,
              activeRoute === "MisPrestamos" && styles.bottomNavLabelActive,
            ]}
          >
            Mis préstamos
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNavBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E3E6EE",
    paddingTop: 10,
    paddingHorizontal: 12,
  },
  bottomNavItem: {
    minHeight: 44,
    paddingVertical: 6,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  bottomNavIcon: {
    width: 22,
    height: 22,
  },
  bottomNavIconInactive: {
    opacity: 0.55,
  },
  bottomNavLabel: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#6B7280",
  },
  bottomNavLabelActive: {
    color: "#1E3A8A",
    fontWeight: "700",
  },
});
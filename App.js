import { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import CatalogoScreen from "./src/screens/CatalogoScreen";
import SolicitudPrestamoScreen from "./src/screens/SolicitudPrestamoScreen";
import MisPrestamosScreen from "./src/screens/MisPrestamosScreen";
import PanelAdminScreen from "./src/screens/PanelAdminScreen";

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

function MainNavigator() {
  const { isAuthenticated, booting, user } = useAuth();
  const isAdmin = esRolAdmin(user);

  const [authScreen, setAuthScreen] = useState("Login");
  const [appScreen, setAppScreen] = useState("Catalogo");
  const [selectedBook, setSelectedBook] = useState(null);
  const [adminInitialTab, setAdminInitialTab] = useState("Libros");

  useEffect(() => {
    if (!isAuthenticated) {
      setAppScreen("Catalogo");
      setSelectedBook(null);
      setAdminInitialTab("Libros");
    }
  }, [isAuthenticated]);

  const navigation = {
    navigate: (screenName, params = {}) => {
      if (screenName === "Login" || screenName === "Register") {
        setAuthScreen(screenName);
        return;
      }

      if ((screenName === "PanelAdmin" || screenName === "Usuarios") && !isAdmin) {
        setAppScreen("Catalogo");
        return;
      }

      if (params?.book || params?.libro) {
        setSelectedBook(params.book || params.libro);
      }

      if (screenName === "Usuarios") {
        setAdminInitialTab("Usuarios");
        setAppScreen("PanelAdmin");
        return;
      }

      if (params?.initialTab) {
        setAdminInitialTab(params.initialTab);
      }

      setAppScreen(screenName);
    },
    goBack: () => {
      setAppScreen("Catalogo");
    },
  };

  if (booting) {
    return (
      <View style={styles.center}>
        <Text>Cargando sesión...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    if (authScreen === "Register") {
      return <RegisterScreen navigation={navigation} />;
    }
    return <LoginScreen navigation={navigation} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {appScreen === "Catalogo" && <CatalogoScreen navigation={navigation} />}
        {appScreen === "SolicitudPrestamo" && (
          <SolicitudPrestamoScreen
            route={{ params: { book: selectedBook, libro: selectedBook } }}
            navigation={navigation}
          />
        )}
        {appScreen === "MisPrestamos" && <MisPrestamosScreen navigation={navigation} />}
        {appScreen === "PanelAdmin" && (
          <PanelAdminScreen
            route={{ params: { initialTab: adminInitialTab } }}
            navigation={navigation}
          />
        )}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="auto" />
        <MainNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F6F7FB" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { flex: 1 },
});
# Biblioteca Universitaria — Aplicación Móvil

Aplicación móvil multiplataforma del sistema de **Biblioteca Universitaria**, desarrollada con **React Native** y **Expo**. Conectada a la API REST en Render con autenticación por doble encabezado y vistas diferenciadas para alumnos (`USER`) y administradores (`ADMIN`).

---

## Características Principales

### Autenticación y Compatibilidad Multiplataforma
* **Autenticación segura:** Envío de `x-api-token` y `Authorization: Bearer <token>` en cada petición al servidor, con respaldo (*fallback*) configurado en `apiFetch.js` para compilaciones nativas.
* **Resolución de token compatible:** Funciona sin conflictos en Android, iOS y Expo Web.
* **Manejo de errores HTTP:** Cierre de sesión automático en `401 Unauthorized` y avisos de permisos insuficientes en `403 Forbidden`.

### Pantallas y Funcionalidades
* **Catálogo (`CatalogoScreen`):**
  * Búsqueda optimizada con *debounce* de `300 ms` por título o autor y chips horizontales de categorías.
  * **`USER`:** Habilita el botón **Solicitar préstamo** cuando existen ejemplares disponibles.
  * **`ADMIN`:** Oculta las acciones de préstamo y muestra indicadores de disponibilidad de inventario.
* **Préstamos (`MisPrestamosScreen`):**
  * Consulta de libros prestados, fechas y estatus de devolución.
  * **`ADMIN`:** Permite registrar devoluciones con observaciones opcionales (`PATCH /api/loans/books/:id/return`).
* **Panel Administrativo y Usuarios (`PanelAdminScreen` y `UsuariosAminScreen`):**
  * Alta y edición de libros (`POST /api/books`, `PUT /api/books/:id`).
  * Búsqueda de usuarios por nombre o matrícula, cambio de rol (`USER` / `ADMIN`) y control visual de estatus (`Activo` / `Inactivo`).

---

## Tecnologías Utilizadas
* **Framework:** React Native, Expo
* **Compilación Nativa Android:** Expo Prebuild, Android SDK, Gradle (`gradlew`)
* **Backend en la nube:** `https://proyecto-idgs9-v1.onrender.com`

---

## Estructura del Proyecto

```text
src/
├── assets/                   # Íconos y recursos gráficos
├── components/               # Componentes reutilizables y barra inferior (BottomNavBar)
├── context/                  # AuthContext para manejo de sesión y rol activo
├── screens/                  # Pantallas de Catálogo, Préstamos, Panel Admin y Usuarios
├── services/                 # Cliente HTTP (apiFetch) y servicios de usuarios, libros y préstamos
└── utils/                    # Helpers de almacenamiento y manejo de errores de seguridad
```

---

## Requisitos Previos
* **Node.js** v18 o superior y **npm** v9 o superior
* App **Expo Go** instalada en dispositivo Android o iOS (para pruebas rápidas en desarrollo)
* **Android Studio**, **Android SDK** y **JDK 17+** configurados en las variables de entorno del sistema (para compilación nativa del `.apk`)

---

## Instalación y Ejecución en Desarrollo (Expo Go)

1. **Clonar el repositorio y entrar a la carpeta del proyecto:**
   ```bash
   git clone <URL_DEL_REPOSITORIO_MOVIL>
   cd proyectoMovilDZ
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   Crea un archivo `.env` en la raíz del proyecto (puedes guiarte con `.env.example`):
   ```env
   EXPO_PUBLIC_API_URL=https://proyecto-idgs9-v1.onrender.com
   EXPO_PUBLIC_API_APP_TOKEN=utr-idgs9-equipo-a2-e5c8c68e1ca5dad6c7185308
   ```

4. **Arrancar el servidor de Expo:**
   ```bash
   npx expo start -c
   ```
   *(Si tu red Wi-Fi bloquea la conexión entre la PC y el teléfono, inicia con túnel: `npx expo start --tunnel -c`).*

5. **Abrir en el dispositivo:**
   Escanea el código QR desde **Expo Go** (en Android) o desde la cámara del **iPhone** (en iOS).

---

## Generación Nativa del Archivo `.apk` (Expo Prebuild + Gradle)

1. **Generar el proyecto nativo de Android:**
   Desde la raíz de `proyectoMovilDZ`, ejecuta:
   ```bash
   npx expo prebuild --platform android
   ```

2. **Compilar el APK con Gradle:**
   Entra a la carpeta `android` recién generada y ejecuta el wrapper de Gradle:
   * **En Windows (PowerShell / CMD):**
     ```powershell
     cd android
     .\gradlew.bat assembleRelease
     ```
     *(Para versión de depuración sin firma release: `.\gradlew.bat assembleDebug`).*
   * **En macOS / Linux:**
     ```bash
     cd android
     ./gradlew assembleRelease
     ```

3. **Ubicar e instalar el APK:**
   El archivo generado se encuentra en:
   * `android/app/build/outputs/apk/release/app-release.apk` (o `debug/app-debug.apk`).
   Transfiérelo a un dispositivo **Android**, habilita la instalación desde orígenes desconocidos e instálalo.
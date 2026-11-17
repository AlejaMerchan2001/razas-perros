# 🐾 Razas de Perros — API REST + App móvil

Proyecto con la misma arquitectura que la app de ejemplo (Sistema Solar 3D):

```
 Celular (APK)  ─┐
 iPhone / PC     ├──►  API REST en internet (Render)  ──►  datos (razas.json)
 navegador      ─┘         GET · POST · PUT · DELETE
```

Como la API está publicada en internet, **todas las personas ven los mismos datos**: si alguien agrega o elimina una raza desde su celular, los demás lo ven al actualizar.

## Estructura

```
razas-perros/
├── api/                    ← La API (Node.js, sin dependencias)
│   ├── server.js           ← Rutas de la API + sirve la app web
│   ├── package.json
│   ├── data/semilla.json   ← 12 razas iniciales
│   └── public/             ← La app web (lo que se ve en el celular)
│       ├── index.html
│       ├── app.css
│       ├── dibujos.js      ← Dibujos estilo emoji de 36 razas (SVG)
│       └── app.js          ← Aquí se consume la API con fetch()
├── android/                ← Proyecto Android Studio (WebView → APK)
└── render.yaml             ← Configuración para publicar en Render
```

## Rutas de la API

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/api/salud` | Estado del servidor |
| GET | `/api/razas` | Lista todas. Filtros: `?buscar=lab&tamano=grande&ordenar=pesoKg&dir=desc` |
| GET | `/api/razas/:id` | Una raza |
| GET | `/api/razas/aleatoria` | Una raza al azar |
| GET | `/api/razas/estadisticas` | Totales, promedios y récords |
| POST | `/api/razas` | **Agregar** una raza |
| PUT | `/api/razas/:id` | **Editar** una raza |
| DELETE | `/api/razas/:id` | **Eliminar** una raza |
| POST | `/api/razas/reiniciar` | Restaurar los datos originales |

Ejemplo de cuerpo para POST:

```json
{
  "nombre": "Criollo Colombiano",
  "origen": "Colombia",
  "tamano": "mediano",
  "pesoKg": 15,
  "alturaCm": 45,
  "esperanzaVida": 14,
  "energia": 4,
  "hipoalergenico": false,
  "temperamento": "Leal, astuto, resistente",
  "datoCurioso": "Es el perro más común en las calles de Colombia.",
  "imagenUrl": "https://…/foto.jpg"
}
```

`tamano` puede ser: `pequeño`, `mediano`, `grande`, `gigante`. `energia` va de 1 a 5.
Si algo está mal la API responde `400` con la lista de errores en `detalles`.

Cada raza se muestra con un **dibujo estilo emoji** generado en `dibujos.js` (orejas, colores, manchas y hocico propios de la raza). Al agregar una raza, el dibujo se elige solo según el nombre ("Doberman", "golden", "pastor alemán", "criollo"…). El campo `dibujo` guarda cuál se usó. En el detalle, el botón **Ver foto real** trae una foto de otra API pública: [dog.ceo](https://dog.ceo/dog-api/).

---

## ⚡ Atajo: APK ya listo

En `apk-listo/RazasDePerros.apk` hay un APK ya armado y firmado (no necesitas Android Studio):

1. Pásalo al celular e instálalo (acepta "instalar apps de origen desconocido"; si Play Protect avisa, toca **Instalar de todas formas**).
2. Ábrelo. Como aún no sabe tu URL, dirá "No se pudo conectar" → toca **Cambiar dirección de la API** → escribe tu URL de Render (ej. `https://razas-perros-xxxx.onrender.com`) → **Guardar**.
3. La app recuerda la dirección; las próximas veces abre directo.

(Si prefieres generarlo tú con Android Studio, sigue el Paso 5. La carpeta `apk-listo/herramienta` tiene el script con el que se armó.)

## PASO A PASO

### Paso 1 · Instalar lo necesario (una sola vez)
- **Node.js** (versión LTS): https://nodejs.org → descargar e instalar con "Siguiente, Siguiente".
- **Android Studio**: https://developer.android.com/studio (solo para generar el APK).
- Una cuenta en **GitHub** (https://github.com) y otra en **Render** (https://render.com, entra con tu GitHub).

### Paso 2 · Probar en tu computador
1. Descomprime `razas-perros.zip` (por ejemplo en el Escritorio).
2. Abre la carpeta `razas-perros/api`, haz clic en la barra de direcciones del Explorador, escribe `cmd` y Enter.
3. En la ventana negra escribe:
   ```
   node server.js
   ```
   Debe decir: `API Razas de Perros escuchando en http://localhost:3000`
4. Abre en el navegador http://localhost:3000 → ya ves la app. Prueba agregar, editar y eliminar.
5. Para ver solo los datos de la API: http://localhost:3000/api/razas
6. Para detener el servidor: `Ctrl + C` en la ventana negra.

> Probar desde tu celular en la misma red WiFi: en la ventana negra escribe `ipconfig`, busca tu "Dirección IPv4" (ej. 192.168.1.10) y en el celular abre `http://192.168.1.10:3000`.

### Paso 3 · Publicar la API en internet (Render)
1. En GitHub: **New repository** → nombre `razas-perros` → Public → **Create repository**.
2. Clic en **uploading an existing file** → arrastra el **contenido** de la carpeta `razas-perros` (las carpetas `api`, `android`, el `render.yaml` y este README) → **Commit changes**.
3. En Render: **New + → Web Service** → elige el repositorio `razas-perros` y configura:
   - **Root Directory:** `api`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Instance Type:** Free
   → **Deploy Web Service**. Espera a que diga **Live** (2–5 min).
4. Copia tu URL (arriba a la izquierda), por ejemplo `https://razas-perros-abcd.onrender.com`.
5. Ábrela en el celular, en otro PC o en un iPhone: **ya cualquiera puede usar la app** y todos ven los mismos datos.

> ⚠️ Plan gratis: si nadie la usa por 15 min el servidor se duerme; la siguiente carga tarda ~1 min y **los cambios vuelven a los datos originales**. Antes de presentar, ábrela unos minutos antes.

### Paso 4 · Poner tu URL en la app
1. Abre `api/public/app.js` con el Bloc de notas o VS Code.
2. En la línea 6 cambia la URL por la tuya:
   ```js
   const API_POR_DEFECTO = 'https://razas-perros-abcd.onrender.com';
   ```
3. Guarda. (Si quieres, sube también este cambio a GitHub.)

### Paso 5 · Generar el APK en Android Studio
1. Android Studio → **Open** → selecciona la carpeta `razas-perros/android` → **Trust Project**.
2. Espera a que termine "Gradle sync" abajo (la primera vez descarga cosas, puede tardar 5–10 min).
3. Menú **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
4. Cuando salga el aviso abajo a la derecha, clic en **locate**. El archivo es
   `android/app/build/outputs/apk/debug/app-debug.apk`.
5. Pásalo al celular (WhatsApp, Drive o cable), ábrelo y acepta **instalar apps de origen desconocido**.

Al compilar, el proyecto copia automáticamente `api/public` dentro del APK (así el cambio de URL del paso 4 queda incluido).

### Paso 6 · Probar
- **En el emulador de Android Studio** (botón ▶ Run): si tu API está en tu PC, dentro de la app ve a **⋮ → Dirección de la API** y escribe `http://10.0.2.2:3000` (así el emulador ve tu computador).
- **En el celular**: abre la app → debe cargar las razas desde Render. Agrega una raza y ábrela en otro celular o en el navegador → **⋮ → Actualizar datos** → aparece. ✅

### Si algo falla
| Problema | Solución |
|---|---|
| `"node" no se reconoce como comando` | Reinstala Node.js y abre una ventana `cmd` nueva |
| `EADDRINUSE` al iniciar | Ya hay otro servidor abierto: ciérralo o usa `set PORT=4000 && node server.js` |
| La app dice "No se pudo conectar con la API" | Revisa la URL en **⋮ → Dirección de la API** (sin `/api` al final) y que Render diga **Live** |
| Tarda mucho la primera vez | Normal en Render gratis: el servidor estaba dormido |
| Gradle sync falla en Android Studio | **File → Sync Project with Gradle Files**; si pide instalar SDK o JDK, acepta |

## Funciones de la app

- Ver el catálogo con fotos, buscar por nombre u origen, filtrar por tamaño y ordenar.
- Ver el detalle de cada raza (peso, altura, vida, energía, temperamento, dato curioso).
- **Agregar** una raza nueva (formulario con validación).
- **Editar** y **eliminar** razas (con confirmación).
- Raza al azar, estadísticas, estado del servidor y restaurar datos.

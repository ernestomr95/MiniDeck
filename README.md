# MiniDeck

Panel web local y ligero para controlar y monitorizar tu PC con Windows desde un móvil Android viejo, conectado por USB.

Pensado para móviles antiguos (ej. Huawei P10 Lite / Android 8) donde la app original de EmberDeck no es compatible.

## Qué hace
- Muestra lo que suena (sesión multimedia de Windows): título, artista, estado e imagen (cuando la fuente la expone).
- Controles multimedia: anterior / play-pausa / siguiente.
- Cambio de salida de audio (altavoces, auriculares, monitores).
- Botones de apps/accesos rápidos (editables desde la web).
- Estadísticas en tiempo real con gráficas: CPU, RAM, GPU y temperatura GPU.
- Botón para silenciar/activar el micrófono.
- Segunda vista “solo botones” (desliza a la derecha).

## Requisitos
Lee `requirements.txt` para la lista completa.

Resumen rápido:
- Windows 10/11
- Node.js
- Teléfono Android con depuración USB
- ADB (Android Platform Tools)
- (Opcional) GPU NVIDIA para ver uso/temperatura GPU

## Guía paso a paso (lo que tienes que hacer)

### 1) Descarga el proyecto
- Opción A: `git clone <URL_DEL_REPO>`
- Opción B: Descargar ZIP desde GitHub y descomprimirlo en una carpeta (ej. `C:\MiniDeck`).

### 2) Instala Node.js
1. Descarga Node.js (LTS): https://nodejs.org/
2. Instálalo con las opciones por defecto.
3. Comprueba en PowerShell/CMD:
   ```bat
   node -v
   ```

### 3) Instala ADB (Android Platform Tools)
1. Descarga Platform Tools: https://developer.android.com/tools/releases/platform-tools
2. Descomprime la carpeta (ej. `C:\platform-tools`).
3. Asegúrate de que `adb` funcione:
   - O añade `platform-tools` al PATH de Windows,
   - O deja la carpeta `platform-tools` dentro de la carpeta del proyecto.
4. Comprueba:
   ```bat
   adb version
   ```

### 4) Prepara el móvil Android
1. Activa **Opciones de desarrollador** (Ajustes > Acerca del teléfono > pulsa “Número de compilación” varias veces).
2. Activa **Depuración USB**.
3. Conecta el móvil al PC por USB.
4. Acepta el aviso “Permitir depuración USB” y marca **Permitir siempre desde este equipo**.
5. Comprueba en el PC:
   ```bat
   adb devices
   ```
   Debe aparecer tu dispositivo como `device`.

### 5) Inicia el panel en el PC
1. En la carpeta del proyecto, ejecuta:
   ```bat
   INICIAR.bat
   ```
2. El servidor se abrirá en: `http://127.0.0.1:47823`

### 6) Conecta el móvil por USB (recomendado)
1. Ejecuta:
   ```bat
   CONECTAR-USB.bat
   ```
2. En el navegador del móvil abre:
   ```text
   http://127.0.0.1:47823
   ```
3. (Opcional) En Chrome: menú ⋮ > **Añadir a pantalla de inicio**.

> Si no usas USB/ADB reverse, el móvil solo podrá acceder si el servidor escucha en la red local (este proyecto está configurado para uso local/USB por `127.0.0.1`).

### 7) (Opcional) Auto-inicio en Windows
- Instalar auto-inicio:
  ```bat
  INSTALAR-AUTO-INICIO.bat
  ```
- Quitar auto-inicio:
  ```bat
  QUITAR-AUTO-INICIO.bat
  ```

El auto-inicio arranca el servidor y el vigilante (`watch-phone.ps1`), que:
- aplica `adb reverse` cuando detecta el móvil,
- abre el panel en el móvil,
- apaga la pantalla del móvil al bloquear el PC (Win+L) y la enciende al desbloquear.

## Uso
- **Pantalla principal**: media, salida de audio, apps, stats.
- **Apps**: pulsa `+` para mostrar/ocultar. “Editar” para añadir/quitar.
- **Segunda pantalla**: desliza a la derecha (solo botones). Desliza a la izquierda para volver.
- **Pantalla completa**: botón arriba.

## Solución de problemas
- **El móvil no carga la web**: ejecuta `CONECTAR-USB.bat` y confirma que `adb devices` muestra el móvil como `device`.
- **Sale aviso de depuración USB al conectar**: acepta y marca “Permitir siempre desde este equipo”.
- **No aparece GPU/temperatura**: necesitas NVIDIA y `nvidia-smi` disponible.
- **Siguiente/anterior no funciona en YouTube**: depende de si la fuente expone controles multimedia al sistema (en Spotify suele funcionar).
- **No cambia la canción pero sí play/pausa**: misma limitación de la fuente multimedia.

## Limitaciones
- Solo Windows.
- Temperatura CPU no incluida (requiere drivers/servicios adicionales).
- FPS real no incluido (requiere captura tipo PresentMon/ETW).
- Pensado para uso local/USB (`127.0.0.1`).

## Estructura del proyecto
- `server.js` — servidor local y API
- `public/` — interfaz web
- `media.ps1` / `mic.ps1` / `audio-devices.ps1` — integración con Windows
- `watch-phone.ps1` — automatización con ADB
- `*.bat` / `INICIAR-OCULTO.vbs` — arranque y utilidades

## Licencia
MIT (`LICENSE`).



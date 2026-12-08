<div align="center">

<!-- INSERTA AQUÍ EL LOGO O BANNER DE TU SCRIPT -->
<!-- <img src="link_a_tu_logo.png" alt="DP-Phone Logo" width="200"/> -->

# 📱 DP-Phone
**El sistema de telefonía móvil más inmersivo para FiveM**

[![Framework](https://img.shields.io/badge/Framework-QBCore-blue.svg)](https://github.com/qbcore-framework/qb-core)
[![Lua](https://img.shields.io/badge/Code-Lua-2C2D72.svg?logo=lua)](https://www.lua.org/)
[![Version](https://img.shields.io/badge/Versión-0.2.3-success.svg)]()
[![License](https://img.shields.io/badge/Licencia-Privada-red.svg)]()

**DP-Phone** es un recurso avanzado y totalmente personalizable para servidores basados en **QBCore**. Diseñado para ofrecer una experiencia realista y fluida, incluye una NUI moderna, sistema de aplicaciones, gestión física de SIM y hardware, cámara funcional y mucho más.

</div>

---

## 🎥 Demostraciones y Multimedia

<details>
<summary><b>📺 Ver Video de Demostración (Click para desplegar)</b></summary>
<br>

> **Nota para el creador:** Inserta aquí el enlace a tu vídeo de YouTube, Streamable o un GIF mostrando cómo funciona el teléfono.
> 
> `[![Demo DP-Phone](link_imagen_miniatura)](link_video_youtube)`

</details>

<details>
<summary><b>✨ Ejemplos de Interfaz (GIFs)</b></summary>
<br>

<!-- INSERTA AQUÍ TUS GIFS -->
* 🔄 **Animación de encendido:** `[Inserta GIF aquí]`
* 📱 **Navegación fluida:** `[Inserta GIF aquí]`
* 📸 **Uso de la cámara:** `[Inserta GIF aquí]`

</details>

---

## ✨ Características Principales

* 🎨 **Interfaz de Usuario (NUI) Moderna:** Diseño limpio, modo oscuro y personalización de fondos.
* 🚀 **Sistema de Arranque (Boot):** Animación de encendido configurable y *Setup Wizard* para nuevos dispositivos.
* 🔐 **Gestión de Hardware Realista:**
  * **IMEI Único** por dispositivo.
  * **Seguridad:** PIN de 4/8 dígitos o contraseña, simulación de Huella y Face ID.
  * **Modelos 3D y Fundas:** Reflejados en el entorno 3D de tu servidor.
* 📇 **Sistema Avanzado de SIM:**
  * Inserción/Extracción en caliente (hot-swap).
  * Números únicos generados automáticamente.
* 🛒 **iFruit Store:** Descarga, instala, pausa y desinstala aplicaciones con persistencia en base de datos.
* 🔔 **Centro de Notificaciones:** Sistema "Toast" emergente, historial deslizable, modo "No Molestar" y sonidos customizables.
* 💬 **Mensajes y contactos persistentes:** conversaciones, SMS, fotos, vídeos, notas de voz, ubicaciones y contactos se leen y guardan en MySQL; los mensajes entrantes se sincronizan en directo.
* 🌍 **Integración total con el mundo:**
  * **Modo Tableta:** Expansión de UI y cambio de modelo 3D/animación automático.
  * Cámara en tiempo real con zoom y subida directa a Fivemanage.

<details>
<summary><b>📦 Ver lista de Aplicaciones Incluidas</b></summary>

* **⚙️ Ajustes:** Personalización total (fondo, brillo, tamaños, sonidos, notificaciones, privacidad).
* **🛒 Tienda iFruit:** Gestor de aplicaciones.
* **⛅ Tiempo:** Previsión, gráficos y alertas de tormenta (Sincronizado con txAdmin).
* **🪪 Licencias:** Carnets, puntos y estado del DNI.
* **📸 Cámara:** Toma de fotos real y sincronización en la nube.
* **🖼️ Galería:** Almacenamiento persistente por base de datos.
</details>

---

## 🧩 Estructura de la interfaz

`web/index.html` conserva el esqueleto del teléfono y las anclas que necesitan los módulos. Los componentes de alcance sistémico, como el centro de notificaciones y la mascota virtual compartida entre el panel superior y Ajustes, viven en `web/script.js` y `web/styles.css`. Las aplicaciones y módulos compartidos, como comunicaciones, mantienen sus propios archivos bajo `web/apps/`.

Los estilos estáticos viven en `web/styles.css` o en el CSS del módulo correspondiente. En JavaScript solo se mantienen propiedades CSS calculadas durante la ejecución, como colores, porcentajes y coordenadas.

---

## 📋 Requisitos Previos

Asegúrate de tener instalados los siguientes recursos antes de iniciar **DP-Phone**:

* [qb-core](https://github.com/qbcore-framework/qb-core) - Framework principal.
* [ox_lib](https://github.com/overextended/ox_lib) - Librería de utilidades.
* [oxmysql](https://github.com/overextended/oxmysql) - Conexión a base de datos.
* [screenshot-basic](https://github.com/citizenfx/screenshot-basic) - Necesario para la cámara.
* **DP-Inventory** *(o tu inventario personalizado según el fxmanifest)*.

---

## 🛠️ Instalación paso a paso

### 1. Descargar e Instalar
Coloca la carpeta `DP-Phone` dentro de tu directorio de recursos (`resources` o `[qb]`).

### 2. Base de Datos (Automática o Manual)
El recurso crea las tablas automáticamente al iniciarse. Si prefieres importarlas a mano, despliega el código SQL:

Las conversaciones individuales de Mensajes se guardan en `dp_phone_messages` y los contactos en `dp_phone_contacts`. El perfil propio compartido entre Ajustes, Mensajes y Contactos se guarda por personaje (`citizenid`) en `dp_phone_profiles`; no depende de la SIM activa. Los contactos incluyen email y dirección, además de nombre, número y avatar. Al iniciar el recurso se añaden automáticamente las columnas nuevas que falten en `dp_phone_contacts`. Los grupos de Mensajes tienen sus propias tablas `dp_phone_message_groups`, `dp_phone_message_group_members` y `dp_phone_message_group_messages`; son independientes de DarkChat. Al abrir la app, la lista de chats y grupos se muestra sin el indicador de carga; el historial de mensajes se consulta al entrar en cada conversación y muestra el progreso de carga. La app marca como leídos los mensajes del grupo y persiste nuevos mensajes, fotos, vídeos, audios y ubicaciones. Los mensajes propios muestran un reloj mientras se envían, una X si el envío falla, un check gris al enviarse, dos checks grises al entregarse y dos checks blancos al leerse. En conversaciones 1-a-1, entrega y lectura se basan en que el destinatario tenga el teléfono conectado y abra la conversación; los grupos de demostración simulan y persisten esos recibos. La columna `simulate_receipts` permite activar esa simulación por grupo y `delivery_status` guarda el estado del mensaje grupal. Al iniciar el recurso se añaden automáticamente las columnas que falten, incluidas `is_delivered`, `media_type` y `media_duration` en los SMS; además, las columnas multimedia `image_url` de los mensajes se amplían a `TEXT` para admitir enlaces largos. `media_type` distingue foto, vídeo y audio, y `media_duration` guarda la duración del audio en segundos. Los archivos multimedia se alojan fuera de MySQL.

Para importar los ejemplos recuperados del JavaScript, ejecuta manualmente `sql/mensajes_demo.sql` y cambia `@demo_sim` si tu SIM activa no es `108-8626-831`. **Atención: ejecutar este archivo borra primero todos los SMS y todos los grupos/mensajes grupales de todas las SIMs**, y después crea las tablas de nuevo. Los contactos y el resto de datos del teléfono se conservan. El servidor no ejecuta este archivo al iniciar ni al reiniciar el recurso: solo se borran esos historiales si vuelves a ejecutar el SQL manualmente. El script añade seis grupos demo con los recibos simulados activados, sus 51 integrantes y 33 mensajes estáticos, ocho contactos y cuatro chats sin guardar, asociados a `@demo_sim`. Los mensajes nuevos de esos grupos avanzan de enviado a entregado y leído. Los chats individuales que no tenían `seedMessages` se crean usando su texto de previsualización; las frases aleatorias de `SAMPLE_LINES` no eran un historial fijo y no se insertan. Los números de los ejemplos son ficticios: el script no crea SIMs para ellos, así que solo se podrán enviar respuestas cuando el número exista como SIM en el servidor. El ejemplo de Alma no incluía archivos ni una transacción bancaria real, por lo que su ubicación y pago se importan como texto.

<details>
<summary><b>💾 Mostrar código SQL (Click para desplegar)</b></summary>

```sql
CREATE TABLE IF NOT EXISTS `dp_phone_hardware` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `imei` varchar(50) NOT NULL UNIQUE,
    `pin` varchar(10) DEFAULT NULL,
    `faceid` tinyint(1) DEFAULT 0,
    `fingerprint` tinyint(1) DEFAULT 0,
    `settings` LONGTEXT DEFAULT NULL,
    `installed_apps` LONGTEXT DEFAULT NULL,
    `is_configured` tinyint(1) DEFAULT 0,
    `cloud_user` varchar(50) DEFAULT NULL,
    `created_at` timestamp NULL DEFAULT current_timestamp(),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `dp_phone_sim` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `sim_number` varchar(20) NOT NULL UNIQUE,
    `account_username` varchar(50) DEFAULT NULL,
    `account_password` varchar(255) DEFAULT NULL,
    `imei` varchar(50) DEFAULT NULL,
    `activated` tinyint(1) DEFAULT 0,
    `created_at` timestamp NULL DEFAULT current_timestamp(),
    PRIMARY KEY (`id`),
    KEY `idx_sim_imei` (`imei`),
    KEY `idx_sim_number` (`sim_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `dp_phone_gallery` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `imei` varchar(50) NOT NULL,
    `image_url` TEXT NOT NULL,
    `date` timestamp NULL DEFAULT current_timestamp(),
    PRIMARY KEY (`id`),
    KEY `idx_gallery_imei` (`imei`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `dp_phone_contacts` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `sim_number` varchar(20) NOT NULL,
    `name` varchar(50) NOT NULL,
    `number` varchar(20) NOT NULL,
    `avatar_url` varchar(512) DEFAULT NULL,
    `email` varchar(120) DEFAULT NULL,
    `address_text` varchar(255) DEFAULT NULL,
    PRIMARY KEY (`id`),
    KEY `idx_contacts_sim` (`sim_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `dp_phone_profiles` (
    `citizenid` varchar(64) NOT NULL,
    `first_name` varchar(50) DEFAULT NULL,
    `last_name` varchar(50) DEFAULT NULL,
    `avatar_url` varchar(512) DEFAULT NULL,
    `email` varchar(120) DEFAULT NULL,
    `address_text` varchar(255) DEFAULT NULL,
    `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
    PRIMARY KEY (`citizenid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `dp_phone_messages` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `sim_number` varchar(20) NOT NULL,
    `target_number` varchar(20) NOT NULL,
    `message` text DEFAULT NULL,
    `image_url` TEXT DEFAULT NULL,
    `time` timestamp NULL DEFAULT current_timestamp(),
    `is_read` tinyint(1) DEFAULT 0,
    `is_delivered` tinyint(1) NOT NULL DEFAULT 0,
    `location` varchar(64) DEFAULT NULL,
    `media_type` varchar(12) DEFAULT NULL,
    `media_duration` int(11) DEFAULT NULL,
    PRIMARY KEY (`id`),
    KEY `idx_messages_sim` (`sim_number`),
    KEY `idx_messages_pair` (`sim_number`, `target_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```
</details>

### 3. Añadir los Items (QBCore / ox_inventory)
Debes registrar los items en tu base de datos o en tu archivo de configuración de inventario.

```sql
INSERT INTO `items` (`name`, `label`, `weight`, `rare`, `can_remove`) VALUES
('phone', 'Teléfono', 1, 0, 1),
('sim_card', 'Tarjeta SIM', 1, 0, 1);
```

### 4. Configurar Imágenes
Asegúrate de colocar los fondos de pantalla y avatares predeterminados en la ruta: `web/images/backgrounds/`.

### 5. Iniciar el Recurso
Añade la siguiente línea a tu archivo `server.cfg`:
```cfg
ensure DP-Phone
```

---

## ⚙️ Configuración (`config.lua`)

El archivo `config.lua` te permite modificar prácticamente todo. Destacamos:
* `fivemanageAPIKey`: Tu clave para subir fotos al servidor.
* `bootDurationSeconds`: Duración de la pantalla de carga inicial.
* `desktopLongPressTime`: Sensibilidad para editar aplicaciones.
* `phone` / `tablet`: Posiciones, offsets y FOV para los accesorios 3D.
* `dimPhoneWhenMouseOut`: Atenuación inteligente de la pantalla.

---

## 💻 Para Desarrolladores (API & Eventos)

DP-Phone está pensado para ser escalable. Puedes interactuar con el teléfono desde otros scripts usando nuestros exports y eventos.

<details>
<summary><b>Ver Comandos, Exports y Estructura</b></summary>

### Comandos de Testeo
* `/tablet` - Ajusta la posición de la tablet en mano.
* `/testnotif [message/call/random/all] [cantidad]` - Genera notificaciones de prueba.

### Exports del Servidor
```lua
-- Enviar una notificación personalizada a un jugador
exports['DP-Phone']:SendPhoneNotification(targetPlayerId, title, message, appName, icon, avatar, duration)
```

### Eventos Principales
**Cliente:**
* `dp-phone:client:OpenPhone`
* `dp-phone:client:ClosePhone`
* `dp-phone:client:showNotification`
* `dp-phone:client:setBlackout`

**Servidor:**
* `dp-phone:server:requestOpen`
* `dp-phone:server:setBlackout`

### Estructura de Directorios
```text
DP-Phone/
├── 📁 client
│   └── 📄 cl_main.lua
├── 📁 server
│   └── 📄 sv_main.lua
├── 📁 stream
│   ├── 📄 Movil.ytyp
│   ├── 📄 Tablet.ytyp
│   ├── 📄 movil.ydr
│   ├── 📄 movil_amarillo.ydr
│   ├── 📄 movil_azul.ydr
│   ├── 📄 movil_azul_claro.ydr
│   ├── 📄 movil_azul_oscuro.ydr
│   ├── 📄 movil_blanco.ydr
│   ├── 📄 movil_cian.ydr
│   ├── 📄 movil_coral.ydr
│   ├── 📄 movil_fucsia.ydr
│   ├── 📄 movil_gris.ydr
│   ├── 📄 movil_morado.ydr
│   ├── 📄 movil_naranja.ydr
│   ├── 📄 movil_negro.ydr
│   ├── 📄 movil_plateado.ydr
│   ├── 📄 movil_rojo.ydr
│   ├── 📄 movil_rojo_oscuro.ydr
│   ├── 📄 movil_rosa.ydr
│   ├── 📄 movil_verde.ydr
│   ├── 📄 movil_verde_azulado.ydr
│   ├── 📄 movil_verde_lima.ydr
│   ├── 📄 movil_verde_oliva.ydr
│   ├── 📄 tablet.ydr
│   ├── 📄 tablet_amarillo.ydr
│   ├── 📄 tablet_azul.ydr
│   ├── 📄 tablet_azul_claro.ydr
│   ├── 📄 tablet_azul_oscuro.ydr
│   ├── 📄 tablet_blanco.ydr
│   ├── 📄 tablet_cian.ydr
│   ├── 📄 tablet_coral.ydr
│   ├── 📄 tablet_fucsia.ydr
│   ├── 📄 tablet_morado.ydr
│   ├── 📄 tablet_naranja.ydr
│   ├── 📄 tablet_negro.ydr
│   ├── 📄 tablet_plateado.ydr
│   ├── 📄 tablet_rojo.ydr
│   ├── 📄 tablet_rojo_oscuro.ydr
│   ├── 📄 tablet_rosa.ydr
│   ├── 📄 tablet_verde.ydr
│   ├── 📄 tablet_verde_azulado.ydr
│   ├── 📄 tablet_verde_lima.ydr
│   └── 📄 tablet_verde_oliva.ydr
├── 📁 web
│   ├── 📁 apps
│   │   ├── 📁 a-domicilio
│   │   │   ├── 🎨 a-domicilio.css
│   │   │   └── 📄 a-domicilio.js
│   │   ├── 📁 ajustes
│   │   │   ├── 🎨 ajustes.css
│   │   │   └── 📄 ajustes.js
│   │   ├── 📁 archivos
│   │   │   ├── 🎨 archivos.css
│   │   │   └── 📄 archivos.js
│   │   ├── 📁 asistencia
│   │   │   ├── 🎨 asistencia.css
│   │   │   └── 📄 asistencia.js
│   │   ├── 📁 ayuntamiento
│   │   │   ├── 🎨 ayuntamiento.css
│   │   │   └── 📄 ayuntamiento.js
│   │   ├── 📁 banco
│   │   │   ├── 🎨 banco.css
│   │   │   └── 📄 banco.js
│   │   ├── 📁 bawsaq
│   │   │   ├── 🎨 bawsaq.css
│   │   │   └── 📄 bawsaq.js
│   │   ├── 📁 calculadora
│   │   │   ├── 🎨 calculadora.css
│   │   │   └── 📄 calculadora.js
│   │   ├── 📁 camara
│   │   │   ├── 🎨 camara.css
│   │   │   └── 📄 camara.js
│   │   ├── 📁 comms
│   │   │   ├── 🎨 comms.css
│   │   │   └── 📄 comms.js
│   │   ├── 📁 correo
│   │   │   ├── 🎨 correo.css
│   │   │   └── 📄 correo.js
│   │   ├── 📁 cupido
│   │   │   ├── 🎨 cupido.css
│   │   │   └── 📄 cupido.js
│   │   ├── 📁 darkchat
│   │   │   ├── 🎨 darkchat.css
│   │   │   └── 📄 darkchat.js
│   │   ├── 📁 dynasty8
│   │   │   ├── 🎨 dynasty8.css
│   │   │   └── 📄 dynasty8.js
│   │   ├── 📁 ems
│   │   │   ├── 🎨 ems.css
│   │   │   └── 📄 ems.js
│   │   ├── 📁 eventos
│   │   │   ├── 🎨 eventos.css
│   │   │   └── 📄 eventos.js
│   │   ├── 📁 fusion
│   │   │   ├── 🎨 fusion.css
│   │   │   └── 📄 fusion.js
│   │   ├── 📁 galeria
│   │   │   ├── 🎨 galeria.css
│   │   │   └── 📄 galeria.js
│   │   ├── 📁 garaje
│   │   │   ├── 🎨 garaje.css
│   │   │   └── 📄 garaje.js
│   │   ├── 📁 licencias
│   │   │   ├── 🎨 licencias.css
│   │   │   └── 📄 licencias.js
│   │   ├── 📁 llamar
│   │   │   ├── 🎨 llamar.css
│   │   │   └── 📄 llamar.js
│   │   ├── 📁 mdt
│   │   │   ├── 🎨 mdt.css
│   │   │   └── 📄 mdt.js
│   │   ├── 📁 mensajes
│   │   │   ├── 🎨 mensajes.css
│   │   │   ├── 📄 mensajes.js
│   │   │   ├── 📄 emoji-picker-setup.js
│   │   │   └── 📁 vendor/emoji-picker-element
│   │   │       ├── 📄 picker.js
│   │   │       ├── 📄 database.js
│   │   │       ├── 📄 emoji-data-es.json
│   │   │       ├── 📁 i18n
│   │   │       │   └── 📄 es.js
│   │   │       └── 📄 LICENSE-*.txt
│   │   ├── 📁 mi-salud
│   │   │   ├── 🎨 mi-salud.css
│   │   │   └── 📄 mi-salud.js
│   │   ├── 📁 notas
│   │   │   ├── 🎨 notas.css
│   │   │   └── 📄 notas.js
│   │   ├── 📁 rockola
│   │   │   ├── 🎨 rockola.css
│   │   │   └── 📄 rockola.js
│   │   ├── 📁 social
│   │   │   ├── 🎨 social.css
│   │   │   └── 📄 social.js
│   │   ├── 📁 taller
│   │   │   ├── 🎨 taller.css
│   │   │   └── 📄 taller.js
│   │   ├── 📁 taxi
│   │   │   ├── 🎨 taxi.css
│   │   │   └── 📄 taxi.js
│   │   ├── 📁 tiempo
│   │   │   ├── 🎨 tiempo.css
│   │   │   └── 📄 tiempo.js
│   │   ├── 📁 tienda
│   │   │   ├── 🎨 tienda.css
│   │   │   └── 📄 tienda.js
│   │   ├── 📁 tribunal
│   │   │   ├── 🎨 tribunal.css
│   │   │   └── 📄 tribunal.js
│   │   ├── 📁 trivial
│   │   │   ├── 🎨 trivial.css
│   │   │   └── 📄 trivial.js
│   │   ├── 📁 vibora
│   │   │   ├── 🎨 vibora.css
│   │   │   └── 📄 vibora.js
│   │   └── 📁 weazel-news
│   │       ├── 🎨 weazel-news.css
│   │       └── 📄 weazel-news.js
│   ├── 📁 images
│   │   ├── 📁 backgrounds
│   │   │   ├── 🖼️ bg_0.webp
│   │   │   ├── 🖼️ bg_1.webp
│   │   │   ├── 🖼️ bg_10.webp
│   │   │   ├── 🖼️ bg_11.webp
│   │   │   ├── 🖼️ bg_2.webp
│   │   │   ├── 🖼️ bg_3.webp
│   │   │   ├── 🖼️ bg_4.webp
│   │   │   ├── 🖼️ bg_5.webp
│   │   │   ├── 🖼️ bg_6.webp
│   │   │   ├── 🖼️ bg_7.webp
│   │   │   ├── 🖼️ bg_8.webp
│   │   │   └── 🖼️ bg_9.webp
│   │   ├── 🖼️ bspd-logo.webp
│   │   ├── 🖼️ ems-logo.webp
│   │   ├── 🖼️ ifruit-logo.webp
│   │   └── 🖼️ lspd-logo.webp
│   ├── 📄 iconify.js
│   ├── 🌐 index.html
│   ├── 📄 script.js
│   └── 🎨 styles.css
├── 📄 config.lua
├── 📄 fxmanifest.lua
└── 📝 readme.md
```
</details>

---

### Selector de contenido de Mensajes

El selector integra `emoji-picker-element` 1.30.0 y `emoji-picker-element-data` 1.9.0, con interfaz y datos en español empaquetados localmente para funcionar sin conexión. Incluye categorías y los ocho emojis usados más recientemente, guardados localmente; ASCII y símbolos se organizan en pestañas propias con el mismo estilo visual. Los GIFs quedan fuera de esta versión offline.

---

## 🚧 Roadmap y Seguimiento

Queremos ser transparentes con el desarrollo. Aquí tienes lo que está por venir y lo que hemos solucionado.

<details open>
<summary><b>🎯 Próximas Características (To-Do)</b></summary>

- [ ] Integración completa con app de Banco (Transferencias).
- [ ] Aplicación de Twitter/X nativa.
- [ ] Llamadas de voz por WebRTC / Mumble VoIP / PMA-Voice.
- [ ] App de Notas.
- [ ] *(Añade aquí más cosas que tengas pensadas)*
</details>

<details>
<summary><b>🐛 Fallos Conocidos (Known Bugs)</b></summary>

* _Actualmente la app de galería está en fase de desarrollo (UI puede solaparse en resoluciones bajas)._
* *(Añade aquí otros fallos conocidos)*
* *(Añade aquí otros fallos conocidos)*
</details>

<details>
<summary><b>🔧 Registro de Arreglos (Changelog)</b></summary>

* **v1.0.0** - Lanzamiento inicial.
* *(Ejemplo: Solucionado error donde el hot-swap de la SIM no actualizaba los contactos de inmediato).*
* *(Ejemplo: Optimizado el renderizado de la UI en modo tableta).*
</details>

---

## 📸 Galería de Imágenes

<!-- SUSTITUYE LOS ENLACES DE ABAJO POR TUS PROPIAS IMÁGENES -->

| Escritorio | Ajustes | Tienda iFruit |
|:---:|:---:|:---:|
| <img src="URL_IMAGEN_ESCRITORIO_AQUI" width="250"/> | <img src="URL_IMAGEN_AJUSTES_AQUI" width="250"/> | <img src="URL_IMAGEN_TIENDA_AQUI" width="250"/> |

| Cámara | Notificaciones | Modo Tableta |
|:---:|:---:|:---:|
| <img src="URL_IMAGEN_CAMARA_AQUI" width="250"/> | <img src="URL_IMAGEN_NOTIFICACIONES_AQUI" width="250"/> | <img src="URL_IMAGEN_TABLETA_AQUI" width="250"/> |

---

## 📜 Licencia y Créditos

* **Autor:** DP-Scripts
* **Licencia:** Uso Privado. 
  * ❌ Queda estrictamente **prohibida su reventa, filtración o redistribución** (ya sea gratuita o de pago) sin el permiso explícito y por escrito del autor. 
  * ✅ Puedes modificar el código fuente para adaptarlo a las necesidades de tu propio servidor.

## 💬 Soporte
Si tienes dudas, encuentras errores o necesitas ayuda con la instalación, por favor contáctame a través de mis canales habituales o abre un ticket en nuestro Discord.

<!-- INSERTA AQUÍ TU ENLACE A DISCORD SI TIENES -->
<!-- [![Discord](https://img.shields.io/discord/TU_ID_DE_DISCORD?color=5865F2&logo=discord&logoColor=white)](https://discord.gg/TU_LINK) -->

---
<div align="center">
  <i>Desarrollado con ❤️ por DP-Scripts</i>
</div>
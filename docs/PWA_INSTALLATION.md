# AURALOVI — instalación como aplicación web progresiva

AURALOVI mantiene una única base React/Vite y la misma API FastAPI. La identidad estable del manifiesto es `/` (inicio y alcance en el mismo origen). No requiere crear una cuenta adicional ni una aplicación nativa separada.

## Flujo

- Landing y panel de inicio: tarjeta de instalación discreta, sin afectar la navegación principal.
- Chromium compatible: se conserva el evento de instalación y se solicita el diálogo nativo únicamente tras una acción del usuario; si no está disponible se muestra una guía.
- iOS/iPadOS: guía visual de tres pasos para agregar desde Safari; incluye ayuda si el menú Compartir o la opción de agregar no son visibles. El usuario confirma en el sistema. Una web no puede forzar esa instalación. El botón dice “Cómo instalar” cuando el navegador no permite abrir un instalador directo.
- En modo independiente o tras el evento de instalación se oculta la tarjeta. El navegador puede volver a ofrecerla al abrir una pestaña normal.
- Iconos PNG de 180 (Apple), 192 y 512 píxeles; variante maskable con margen seguro. Se conserva la marca infinita existente. Se usan rutas nuevas para evitar reutilizar las imágenes genéricas antiguas.

## Validación antes de anunciar disponibilidad

- Compilar el frontend y verificar el manifiesto y los iconos generados.
- En iPhone/Safari, instalar con “Abrir como app web”, abrir desde el nuevo icono y comprobar inicio de sesión, navegación y que no aparezca la tarjeta de instalación.
- En Android/Chrome y escritorio, verificar el diálogo nativo cuando sea elegible, la cancelación y la guía alternativa.
- Si existe una instalación antigua, verificar actualizaciones o eliminar el acceso antiguo y reinstalar; puede ser necesario volver a iniciar sesión. Los datos del servidor no se eliminan por quitar el acceso.
- Verificar en HTTPS, en el entorno de demostración autorizado. Instalación no equivale a soporte de operaciones sin conexión ni validación comercial. No se cambian pagos, API, datos, autorizaciones ni reglas de caché de datos.

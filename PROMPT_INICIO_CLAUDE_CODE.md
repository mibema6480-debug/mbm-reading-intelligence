# Prompt de inicio para Claude Code

Copia todo el bloque de abajo y pégalo como primer mensaje en Claude Code, con el repositorio `mbm-reading-intelligence` seleccionado.

---

Hola, soy MBM. Este repositorio es mi app personal **MBM Reading Intelligence** (Read / Watch / Listen), migrada desde un chat de Claude. Conversa conmigo en español; la interfaz de la app debe quedar siempre en inglés.

Antes de cambiar nada:
1. Lee `README.md` y `CLAUDE.md` completos.
2. Instala lo necesario y corre las pruebas: `npm install`, `npx playwright install chromium`, `npm test` y `npm run test:single`. Dime cuántas comprobaciones pasan.
3. Verifica que GitHub Pages esté publicando la carpeta `docs/` de la rama `main` y dame el enlace del sitio. Si no está activado, dime exactamente qué tengo que hacer en la configuración del repositorio.

Luego, en este orden:
4. **Limpieza de estilos:** consolida `docs/css/styles.css` (hoy tiene capas de V5 a V5.3 con muchos `!important`) en una hoja limpia con variables CSS, sin cambiar el aspecto actual. Compara capturas a 390 px y 1366 px antes y después, y muéstrame el resultado.
5. **Versión instalable:** convierte el sitio en una PWA liviana (manifest e íconos simples, service worker para uso sin conexión), para agregarla a la pantalla de inicio del iPhone. Las pruebas deben seguir pasando.
6. Haz commit y push de cada paso por separado, con mensajes claros, y avísame cuando el sitio publicado esté actualizado.

Reglas importantes: el repositorio es público, así que nunca subas notas, respaldos, correos ni los textos de los newsletters. No declares nada terminado sin haberlo verificado.

Después de esto, quiero poder pedirte colecciones nuevas (por ejemplo, Budismo) siguiendo la sección "Adding a collection" del README.

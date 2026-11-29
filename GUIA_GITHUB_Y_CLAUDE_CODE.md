# Guía: de cero a Claude Code (sin cuenta de GitHub)

Tiempo estimado: 10–15 minutos. Todo se puede hacer desde el teléfono, salvo la opción B del paso 4.

## 1. Crear la cuenta de GitHub
1. Entra a https://github.com/signup
2. Usa tu correo personal, crea una contraseña y elige un nombre de usuario corto (aparecerá en el enlace de tu app: `https://<usuario>.github.io/...`).
3. Confirma el correo con el código que te envían. El plan gratuito es suficiente.

## 2. Crear el repositorio vacío
1. Entra a https://github.com/new
2. **Repository name:** `mbm-reading-intelligence`
3. **Public** (GitHub Pages gratuito publica desde repositorios públicos; tus notas nunca se suben, quedan en tu navegador).
4. Marca **Add a README file** (Claude Code necesita un repositorio que ya exista).
5. **Create repository**.

## 3. Conectar GitHub a Claude Code
1. Abre https://claude.ai/code (o la pestaña **Code** en la app de Claude).
2. Te pedirá conectar GitHub: acepta e instala la **Claude GitHub App**, dándole acceso al repositorio `mbm-reading-intelligence`.
3. Si te pide crear un entorno, deja los valores por defecto.

## 4. Subir el código al repositorio (elige una)
**A. Lo subo yo (recomendado, desde el teléfono):** vuelve al chat donde preparamos esto y escribe: *"Ya creé el repositorio <usuario>/mbm-reading-intelligence, súbelo"*. Yo lo conecto a esa sesión y subo todos los archivos.

**B. Lo subes tú (requiere computador):** descomprime el zip; en el repositorio, **Add file → Upload files**; arrastra **el contenido** de la carpeta `mbm-reading-intelligence` (incluidas las carpetas `docs`, `tests`, `tools`); **Commit changes**. Los navegadores del teléfono no suben carpetas completas.

## 5. Activar el sitio (GitHub Pages)
1. En el repositorio: **Settings → Pages**.
2. **Build and deployment → Source:** *Deploy from a branch*.
3. **Branch:** `main` y carpeta **`/docs`** → **Save**.
4. En 1–2 minutos tu app estará en `https://<usuario>.github.io/mbm-reading-intelligence/`.
5. En el iPhone: ábrela en Safari → Compartir → **Agregar a pantalla de inicio**.

## 6. Empezar en Claude Code
1. En claude.ai/code elige el repositorio `mbm-reading-intelligence`.
2. Pega el contenido de `PROMPT_INICIO_CLAUDE_CODE.md`.
3. Claude Code trabaja en una rama y propone los cambios como *pull request*: ábrelo en GitHub y pulsa **Merge** para publicarlos (o pídele que te guíe).

## Tus notas actuales
- Si usaste el archivo HTML V5.x: en esa versión pulsa **Backup → Download**, y en la nueva app **Backup → Restore** con ese archivo.
- La versión en la página de Claude guarda sus notas en otra base; si escribiste ahí y quieres pasarlas, pídemelo y te genero el respaldo.

## Qué NO subir nunca
Respaldos (`mbm-reading-backup-*.json`), textos de newsletters, correos, contraseñas o datos personales. El repositorio es público.

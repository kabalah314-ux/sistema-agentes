# sistema-agentes

[![CI](https://github.com/kabalah314-ux/sistema-agentes/actions/workflows/ci.yml/badge.svg)](https://github.com/kabalah314-ux/sistema-agentes/actions/workflows/ci.yml) ![License: MIT](https://img.shields.io/badge/license-MIT-blue)

**Un sistema operativo en texto plano para trabajar con agentes de IA que programan.** Cada proyecto tiene su cuaderno; las guías se revisan antes de construir nada; las listas de control dicen cómo se comprobó cada tarea; y hay una memoria compartida, el *cerebro*, que cualquier agente (Claude Code, Codex, Cursor, Gemini…) puede leer y ampliar a través de un servidor MCP.

[English](README.md) · [El método](docs/es/metodo.md) · [¿Por qué no simplemente…?](docs/why.md) · [Clientes MCP](docs/clients.md)

---

## El problema
Los agentes que programan son rápidos y olvidadizos. Cada sesión empieza de cero, un agente no sabe lo que hizo otro ayer, y «hazme X» produce *una* X, no la que tenías en la cabeza. En cuanto llevas más de dos proyectos, se te va el tiempo en volver a explicar el contexto y en pillar los mismos errores.

## Qué es
El método con el que llevo cada día muchos proyectos con agentes, convertido en plantillas y herramientas pequeñas:

| Pieza | Qué hace |
|---|---|
| **Cuaderno de proyecto** ([templates/project](templates/project)) | Cinco archivos por proyecto: brújula (`CLAUDE.md`/`AGENTS.md`), plan (`GUIDE.md`), lo que decide el dueño, que manda sobre todo (`DECISIONS.md`), el ahora (`STATUS.md`) y la historia (`LOG.md`) |
| **Guía → revisión → construir** ([docs/es/metodo.md](docs/es/metodo.md)) | Nada se construye sin una guía aprobada. Antes la revisa otro agente sin contexto previo; en la práctica salen 10-15 problemas reales por guía |
| **Arnés** ([templates/harness](templates/harness)) | Lista de control por fases. Una casilla solo se marca cuando la tarea está *comprobada*, y dice cómo |
| **El cerebro** ([templates/brain](templates/brain)) | Carpeta de memoria compartida: índice, fichas de proyecto, registro con fechas y buzón para las sugerencias de los agentes. Los datos llevan fecha y fuente; los agentes añaden, no borran |
| **cerebro-mcp** ([cerebro-mcp](cerebro-mcp)) | Servidor MCP que da el cerebro a cualquier agente, con esas reglas impuestas en el código |
| **Herramientas** ([tools](tools)) | `notebook.py` (proyecto nuevo, actividad, qué falta) y `privacy_check.py` (secretos y datos personales, también en el historial de git) |
| **Hooks** ([hooks](hooks)) | Al empezar la sesión bajan el cerebro; al terminar, comprueban la privacidad y hacen commit |
| **Ejemplo** ([example](example)) | *Corner Café*, un proyecto inventado con su cerebro y su cuaderno completos, a medio construir |

## Instalación (unos 5 minutos)
Necesitas Node 20+, Python 3.10+ y git.

```bash
git clone https://github.com/kabalah314-ux/sistema-agentes.git
cd sistema-agentes/cerebro-mcp
npm ci && npm run build && npm run smoke     # «SMOKE OK» = el servidor funciona
```

Pruébalo con el ejemplo en Claude Code:
```bash
claude mcp add cerebro -- node /ruta/completa/sistema-agentes/cerebro-mcp/dist/index.js --root /ruta/completa/sistema-agentes/example
```
Pregúntale a tu agente: *«¿Cómo va corner-cafe y hay algo esperando al dueño?»*. Llamará a `project_status` y encontrará la duda sobre los festivos que otro agente dejó en el buzón.

Tu propio espacio de trabajo:
```bash
mkdir mi-trabajo && cp -r sistema-agentes/templates/brain mi-trabajo/brain
python sistema-agentes/tools/notebook.py new mi-proyecto "Mi proyecto" --root mi-trabajo
python sistema-agentes/tools/notebook.py check --root mi-trabajo
```

## Lo que garantiza cerebro-mcp
Está impuesto en el código y cubierto por pruebas:
- **Nada fuera de la carpeta de trabajo.** Rechaza `..`, rutas absolutas, otras unidades, enlaces simbólicos, junctions y `.git`.
- **Solo inserta.** Nunca cambia ni borra lo que ya hay.
- **Un solo escritor por archivo a la vez**, con bloqueo y renombrado atómico. Probado con 25 escritores a la vez.
- **No guarda secretos.** Rechaza cualquier texto que parezca uno, con los mismos patrones que `privacy_check.py`.
- **No hace commits.** Eso lo hacen los hooks o tú.

## Límites
- La búsqueda es por coincidencia de texto, sin embeddings.
- La CI corre en Ubuntu y en Windows; macOS debería funcionar, pero aún no está en la CI.

## Autor
**Oscar Conesa** (Barcelona). Trabaja sus proyectos con Claude Code y Codex sobre este sistema cada día. Más en [ooox.es/oscar](https://ooox.es/oscar). Licencia [MIT](LICENSE).

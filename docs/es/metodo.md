# El método

Cómo lleva una sola persona muchos proyectos con agentes de programación (Claude Code, Codex…) sin perder el hilo, sin repetir errores y sin sorpresas con lo que construye el agente.

## El problema
Los agentes son rápidos y olvidadizos. Cada sesión empieza de cero, un agente no sabe lo que hizo otro, y «hazme X» produce *una* X, no la que tenías en la cabeza. Las soluciones de abajo son aburridas a propósito: archivos de texto, cada uno con un solo trabajo, que cualquier agente puede leer.

## 1. Un cuaderno por proyecto
Cada carpeta de proyecto tiene cinco archivos y cada uno responde a una pregunta:

| Archivo | Qué responde | Quién lo escribe |
|---|---|---|
| `CLAUDE.md` / `AGENTS.md` | ¿Qué es esto y qué leo primero? (una pantalla) | el agente, siempre al día |
| `GUIDE.md` | ¿Qué construimos, cómo y en qué fases? | lo redacta el agente y **lo aprueba el dueño** |
| `DECISIONS.md` | ¿Qué ha decidido el dueño? (manda sobre todo) | el agente, con las palabras del dueño y la fecha |
| `STATUS.md` | ¿Dónde estamos *ahora*, qué sigue y qué espera al dueño? | el agente, en cada sesión |
| `LOG.md` | ¿Qué se hizo en cada sesión? | el agente, en cada sesión |

Separar el «ahora» (`STATUS`) de la historia (`LOG`) hace que lo primero que lee el agente sea corto. Separar lo decidido (`DECISIONS`) de lo propuesto evita que un agente tome su propia sugerencia de ayer por un requisito.

## 2. Fases, y nada sin una guía aprobada
Idea → Shape → Build → Launch. Un proyecto no entra en Build sin la guía aprobada.

Para cualquier cosa con varias partes, tres pasos y en este orden:
1. **Primero la guía completa.** Todas las secciones, con los casos raros, para que las piezas encajen *antes* de que exista el código.
2. **Revisión independiente.** Otro agente, sin el contexto del primero, lee la guía y los archivos reales de los que depende, buscando huecos, contradicciones y agujeros de seguridad. Lo que encuentra y su arreglo van a la sección 7 de la guía, y la versión sube. En la práctica salen 10-15 problemas reales por guía.
3. **Construir sin parar**, marcando la lista de control.

## 3. El arnés
`HARNESS.md` convierte la guía en una lista de control, con una sección por fase. Una casilla solo se marca cuando la tarea está **hecha y comprobada**, y la línea dice cómo (nombre del test, orden, URL). No se empieza la fase siguiente con casillas abiertas en la anterior. La sección «Encontrado al construir» recoge lo que la guía no previó y alimenta la siguiente versión.

## 4. El cerebro: memoria compartida entre todos tus agentes
Una carpeta (mejor un repo de git privado) que leen todos los agentes:
- `AGENTS.md`: las reglas para leerla y escribir en ella.
- `INDEX.md`: una línea por página.
- `cards/`: una ficha corta por proyecto que apunta a su cuaderno.
- `log.md`: lo que ha cambiado, lo más nuevo arriba.
- `inbox/`: donde los agentes dejan dudas y sugerencias en vez de tocar las páginas.

Dos reglas la mantienen fiable: **cada dato lleva fecha y fuente**, y **los agentes añaden, no borran**. Un dato equivocado se corrige con una línea fechada, no se elimina. Lo que un agente deduce pero no puede comprobar va al buzón, y ahí decide el dueño.

`cerebro-mcp` da acceso al cerebro a cualquier agente compatible con MCP, con herramientas que obligan a cumplir esas reglas: buscar y leer, escribir solo insertando, nunca salir de la carpeta de trabajo y nunca guardar secretos.

## 5. Fábricas y proyectos
Hay trabajo que se repite: un vídeo por semana, una web por cliente. Eso es una **fábrica**: un `METHOD.md` con pasos fijos y paradas claras donde el agente tiene que esperar un «sí». Todo lo demás es un **proyecto** con su guía. Saber en cuál estás cambia cuánta libertad tiene el agente.

## 6. Lo que siempre decide el dueño
El dinero, borrar trabajo importante, los cambios irreversibles en producción, el git destructivo, las credenciales y todo lo que se publica o se envía en su nombre. El agente propone y el dueño dice que sí. Todo lo demás, el agente lo hace y lo cuenta.

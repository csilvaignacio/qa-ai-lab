---
name: playwright-cli-session
description: Cómo abrir el demo de OrangeHRM con playwright-cli en este proyecto, con o sin sesión, sin exponer credenciales, y cómo ubicar elementos y obtener código y locators. Úsala antes de explorar la app o recorrer un escenario en vivo.
user-invocable: false
---

# Navegador (`playwright-cli`) en este proyecto

Controlas el navegador con `npx playwright-cli -s=<session> <comando>`, siempre con el mismo nombre de sesión. Para comandos que no aparecen aquí, usa `npx playwright-cli --help`.

1. **Abrir con la sesión iniciada:**
   - **Si `Setup` falla o la URL base sale `undefined`, detente.** No abras el navegador ni escribas el plan, el test ni ningún otro archivo. Devuelve el comando que fallaste y su salida, y explica qué falta. No uses credenciales que veas en la página ni en otro lugar.
   - `npx playwright test --project=Setup --reporter=list` renueva `playwright/.auth/auth.json`.
   - `node -e "require('dotenv').config({ path: 'env-files/.env', quiet: true }); console.log(process.env.BASE_URL)"` imprime la URL base. No leas `env-files/.env` directamente: tiene las credenciales.
   - `open`, después `state-load playwright/.auth/auth.json` y después `goto <BASE_URL>/<ruta>`.
   - Para un escenario sin sesión, omite `state-load`.
   - Nunca escribas credenciales con la CLI: `fill` las imprime en "Ran Playwright code". Para estar en la app con sesión usa `state-load`; en el código, un login válido usa `getCredentials()`.
2. **Ubicar elementos:** `snapshot` actualiza las referencias (`e12`) y `find "<texto>"` busca en el último snapshot. Toma un `snapshot` nuevo después de cada cambio de página, porque las referencias viejas dejan de valer.
3. **Actuar:** `click`, `fill`, `select`, `check` y `press` reciben una referencia e imprimen el código equivalente en "Ran Playwright code". Ese código es la base del test.
4. **Verificar:** `generate-locator <ref>` da el locator de un elemento para una aserción, y `eval "el => el.textContent" <ref>` lee un texto esperado.
5. **Cerrar:** `close` al terminar. Si cerraste sesión en la app, vuelve a correr el proyecto `Setup`, porque el logout invalida la sesión compartida.

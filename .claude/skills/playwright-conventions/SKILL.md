---
name: playwright-conventions
description: Convenciones obligatorias de este proyecto para tests de Playwright y TypeScript contra OrangeHRM (esperas, selectores, arquitectura, sesión y datos). Úsala al escribir, corregir o revisar tests, Page Objects, fixtures o archivos de data/.
user-invocable: false
---

# Convenciones de Playwright de este proyecto

Estas reglas valen para todo el código de `tests/`, `pages/`, `fixtures/`, `utils/` y `data/`. Los hooks de `.claude/hooks/` bloquean parte de ellas, pero se aplican todas aunque ningún hook las detecte.

## Sincronización y esperas

- Solo aserciones web-first, que reintentan solas: `await expect(locator).toBeVisible()`, `toHaveText()`, `toHaveValue()`, `toHaveURL()`. Para condiciones que no cubren, `expect.poll()` o `expect(...).toPass()`.
- Prohibido esperar a mano: `waitForTimeout`, `waitForSelector`, `waitForLoadState`, `waitForURL`, `networkidle`, `setTimeout` o bucles de reintento.
- Prohibido afirmar sobre un valor ya leído, porque no reintenta: `expect(await locator.textContent()).toBe(...)` o `expect(await locator.isVisible()).toBe(true)`.
- Prohibido decidir el flujo con `isVisible()`, `isEnabled()` o `count()`, porque no esperan.
- No subas timeouts (`test.setTimeout`, `test.slow()`, `{ timeout }`) para tapar lentitud: los globales están en `playwright.config.ts`.
- Nada de `{ force: true }`: si un clic necesita forzarse, el test no está esperando el estado correcto.

## Selectores

- Solo `getByRole`, `getByLabel`, `getByPlaceholder`, `getByText` o `getByTestId`, encadenados o con `.filter()`.
- Para elementos interactivos, `getByRole` con `name`. `getByText` solo para contenido que no es interactivo.
- Prohibido XPath y CSS (`'.clase'`, `'#id'`, `'xpath=...'`, `'//...'`), `page.$`, `page.$$` y `locator('text=...')`.
- Prohibido seleccionar por posición (`.nth()`, `.first()`, `.last()`): acota con un contenedor, como `getByRole('row').filter({ hasText: ... })`.
- Usa `exact: true` cuando el nombre sea ambiguo, y expresiones regulares para texto dinámico.
- Los locators se declaran `readonly` en el constructor del Page Object.

## Arquitectura y aislamiento

- Un test por archivo, en `tests/<module>/<scenario-name>.spec.ts`, con `test` y `expect` importados desde `@fixtures/hooks-fixture`.
- Los Page Objects viven en `pages/`, con locators y acciones y sin aserciones, y se registran en `fixtures/pom-fixture.ts`. Los tests los reciben como fixtures, nunca con `new`.
- Se navega con el `goto()` del Page Object, nunca con `page.goto` en el test.
- Las aserciones van en el test y comprueban un resultado observable, no solo que no hubo error.
- Cada test va dentro de un `test.describe` con el nombre del grupo del plan, y se llama como el escenario; los dos sin el número.
- El nombre del grupo es corto, de una a tres palabras, y nombra el área funcional: `Login`, `Sesión`, `Recuperar contraseña`. No describe el comportamiento, que ya lo dice el nombre del test, porque el reporte muestra los dos juntos (`grupo › escenario`). Los escenarios de una misma área comparten grupo, aunque estén en archivos distintos.
- Cada paso del plan va en un `await test.step()` dentro del test, nunca en un Page Object, con sus acciones y aserciones. El título es el texto del paso, sin el número ni los backticks. Los pasos no se anidan. Si un paso posterior necesita un valor, el paso lo devuelve: `const cookies = await test.step(...)`.
- Cada `test` declara su `annotation` y, solo si su criticidad lo justifica, un `tag`, en su segundo argumento:
  - `annotation` (siempre): `{ type: 'spec', description: 'specs/<module>.plan.md' }`, con el plan del que sale el escenario. Reemplaza al comentario `// spec:`, que no se usa.
  - `tag` (máximo uno): lo decide el planner y queda en el campo `**Tag:**` de cada escenario del plan; el test lleva ese mismo, o ninguno. No se pone por defecto: se decide escenario por escenario según qué pasa si ese flujo falla, y que el módulo sea crítico no hace críticos a todos sus tests.
    - `@smoke`: camino indispensable, sin el cual el módulo no se puede usar. En login: el acceso válido y el logout.
    - `@regression`: flujo o regla crítica que no bloquea el uso básico, pero cuya falla tiene un impacto real en la seguridad, el acceso o los datos. En login: el rechazo de credenciales inválidas y la protección de rutas internas.
    - Sin `tag`: validaciones de formulario, casos borde y navegación secundaria.
- Un test sigue un solo camino: sin `if`, bucles ni `try/catch`.
- Cada test corre solo, en cualquier orden y en paralelo. Prohibido `test.describe.serial`, `test.describe.configure({ mode: 'serial' })`, variables compartidas a nivel de módulo y `beforeAll` que cree datos para varios tests.

## Sesión (`storageState`)

- El proyecto `Setup` (`tests/global.setup.ts`) inicia sesión una sola vez y guarda `playwright/.auth/auth.json`. El proyecto `chromium` lo carga en todos los tests, así que **los tests no hacen login**: empiezan con la sesión iniciada.
- Solo `tests/global.setup.ts` guarda el `storageState`. Ningún test lo escribe.
- **Escenarios de login:** empiezan sin sesión con `test.use({ storageState: { cookies: [], origins: [] } })`.
- **Escenarios que cierran sesión:** también empiezan sin sesión e inician la suya dentro del test con `loginPage.login()` y `getCredentials()`. El logout invalida la sesión en el servidor: con la sesión compartida, rompería a los tests que corren en paralelo.

## Datos y entorno

- Nada hardcodeado: los valores que se ingresan y los textos esperados que dependen de ellos salen de `data/<module>/<entity>.json`, o de `data/common/` si los comparten varios módulos. Se importan con el alias `@data`.
- Claves en inglés y en camelCase, agrupadas por caso (`valid`, `invalid`). Las claves existentes no se modifican, porque otros tests pueden usarlas.
- Si un test crea datos, los hace únicos en cada ejecución con un sufijo, como `` `${employee.valid.lastName}${Date.now()}` ``. Es lo único que se genera en el test.
- Las URLs son rutas relativas a `baseURL` (variable `BASE_URL`), nunca absolutas.
- Las credenciales se obtienen con `getCredentials()` de `@utils/credentials`, que lee `USER_NAME` y `PASSWORD` y falla con un mensaje claro si faltan. Nunca salen de `data/` ni se escriben en el código.
- Nunca se versionan `env-files/.env*` (salvo `.env.example`) ni `playwright/.auth/`.
- Carpetas, archivos, clases, métodos, variables y claves en inglés.

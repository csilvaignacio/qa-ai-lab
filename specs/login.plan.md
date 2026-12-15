# Login: plan de pruebas

## Resumen

Pantalla de acceso de OrangeHRM (`/web/index.php/auth/login`), cierre de sesión desde el Dashboard, protección de rutas internas sin sesión y enlace «Forgot your password?» (solo hasta la pantalla «Reset Password», sin enviar la solicitud). Todos los escenarios son independientes y ninguno usa la sesión guardada en `playwright/.auth/auth.json`.

Nota para el generator: el proyecto `chromium` carga esa sesión por defecto. Los escenarios «sin sesión» y «sesión propia» deben arrancar con el estado de almacenamiento vacío (`test.use({ storageState: { cookies: [], origins: [] } })`). El login válido usa `getCredentials()`; el logout solo se hace en la sesión que el propio test inició, nunca en la compartida.

## Cobertura

| Condición o combinación                                            | Destino |
| ------------------------------------------------------------------ | ------- |
| Usuario válido + contraseña válida                                 | 1.1     |
| Usuario válido + contraseña incorrecta                             | 1.7     |
| Usuario inexistente + contraseña incorrecta                        | 1.2     |
| Usuario inexistente + contraseña válida                            | 1.8     |
| «Username» vacío + «Password» vacío                                | 1.3     |
| «Username» lleno + «Password» vacío                                | 1.4     |
| «Username» vacío o con solo espacios + «Password» lleno            | 1.5     |
| El mensaje «Required» desaparece al completar el campo             | 1.9     |
| «Password» enmascarado                                             | 1.6     |
| Logout: vuelve al login                                            | 2.1     |
| Logout: la sesión anterior deja de servir                          | 2.2     |
| Ruta interna sin sesión: redirige al login                         | 3.1     |
| Ruta interna sin sesión: vuelve a la ruta pedida tras autenticarse | 3.2     |
| Recuperar contraseña: abrir la pantalla                            | 4.1     |
| Recuperar contraseña: cancelar                                     | 4.2     |
| Recuperar contraseña: enviar con «Username» vacío                  | 4.3     |
| Recuperar contraseña: enviar con un usuario inexistente            | 4.4     |

## Escenarios

### 1. Login

#### 1.1. Acceso con credenciales válidas lleva al Dashboard

**Archivo:** `tests/login/login-valid-credentials.spec.ts`
**Estado inicial:** sin sesión
**Datos:** ninguno (credenciales vía `getCredentials()`)
**Riesgo:** rechaza un usuario válido o, tras autenticarlo, no lo lleva al Dashboard.
**Tag:** `@smoke`

**Pasos:**

1. Abrir la pantalla de login.
   - espera: se ve el encabezado «Login» y los campos «Username» y «Password».
2. Completar «Username» y «Password» con `getCredentials()` y pulsar «Login».
   - espera: la URL termina en `/dashboard/index` y se ve el encabezado «Dashboard».

#### 1.2. Credenciales inexistentes muestran «Invalid credentials»

**Archivo:** `tests/login/login-invalid-credentials.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `user.invalid` en `data/login/user.json`
**Riesgo:** acepta credenciales que no existen, o rechaza sin mostrar el mensaje de error o dejando al usuario fuera de la pantalla de login.
**Tag:** `@regression`

**Pasos:**

1. Abrir la pantalla de login.
   - espera: se ve el botón «Login».
2. Completar «Username» con `user.invalid.userName` y «Password» con `user.invalid.password`, y pulsar «Login».
   - espera: aparece una alerta con el texto «Invalid credentials».
   - espera: la URL sigue terminando en `/auth/login` y no se ve el encabezado «Dashboard».

#### 1.3. Enviar el formulario vacío marca ambos campos como «Required»

**Archivo:** `tests/login/login-empty-fields.spec.ts`
**Estado inicial:** sin sesión
**Datos:** ninguno
**Riesgo:** no valida los campos obligatorios en el cliente y envía un formulario vacío al servidor (aparece «Invalid credentials» en vez de «Required»).
**Tag:** ninguno
**Límite:** el test no comprueba que cada mensaje «Required» esté bajo su campo. La app no asocia los mensajes con los campos (sin `aria-describedby`, `aria-invalid` ni `for`), y distinguirlos exigiría CSS, XPath o posición, que las convenciones prohíben. Solo se verifica que hay dos mensajes «Required».

**Pasos:**

1. Abrir la pantalla de login y pulsar «Login» sin completar nada.
   - espera: aparecen dos mensajes «Required».
   - espera: la URL sigue terminando en `/auth/login` y no hay alerta «Invalid credentials».

#### 1.5. «Username» con solo espacios se trata como vacío

**Archivo:** `tests/login/login-whitespace-username.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `user.invalid.whitespaceUserName` y `user.invalid.password` en `data/login/user.json`
**Riesgo:** acepta un «Username» compuesto solo por espacios como valor válido y lo envía al servidor, en vez de exigirlo como obligatorio.
**Tag:** ninguno
**Límite:** el test no comprueba que el mensaje «Required» esté bajo «Username», porque la app no asocia los mensajes con los campos (sin `aria-describedby`, `aria-invalid` ni `for`) y distinguirlos exigiría CSS, XPath o posición, que las convenciones prohíben. Con «Password» completo, un único mensaje «Required» es la señal de que «Username» se trató como vacío.

**Pasos:**

1. Abrir la pantalla de login.
   - espera: se ve el botón «Login».
2. Completar «Username» con `user.invalid.whitespaceUserName` y «Password» con `user.invalid.password`, y pulsar «Login».
   - espera: aparece un solo mensaje «Required».
   - espera: no hay alerta «Invalid credentials» y la URL sigue terminando en `/auth/login`.

#### 1.7. Usuario válido con contraseña incorrecta muestra «Invalid credentials»

**Archivo:** `tests/login/login-wrong-password.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `user.invalid.password` en `data/login/user.json` (el usuario válido sale de `getCredentials()`)
**Riesgo:** acepta cualquier contraseña si el usuario existe: quien conozca un nombre de usuario entra en su cuenta. El escenario 1.2 no lo detecta, porque usa un usuario que no existe.
**Tag:** `@regression`

**Pasos:**

1. Abrir la pantalla de login.
   - espera: se ve el botón «Login».
2. Completar «Username» con el usuario de `getCredentials()` y «Password» con `user.invalid.password`, y pulsar «Login».
   - espera: aparece una alerta con el texto «Invalid credentials».
   - espera: la URL sigue terminando en `/auth/login` y no se ve el encabezado «Dashboard».

### 2. Sesión

#### 2.2. Tras «Logout» la sesión deja de ser válida

**Archivo:** `tests/login/logout-invalidates-session.spec.ts`
**Estado inicial:** sesión propia
**Datos:** ninguno (credenciales vía `getCredentials()`)
**Riesgo:** el logout solo cambia la pantalla o borra la cookie del navegador, pero la sesión sigue activa en el servidor: quien tenga la cookie anterior puede volver al Dashboard.
**Tag:** `@smoke`

**Pasos:**

1. Iniciar sesión con `getCredentials()` en un contexto propio y, con el Dashboard visible, guardar las cookies de esa sesión.
   - espera: se ve el encabezado «Dashboard».
2. Abrir el menú de usuario (imagen «profile picture» de la cabecera) y elegir «Logout».
   - espera: la URL termina en `/auth/login`.
   - espera: se ve el botón «Login».
3. Restaurar en el navegador las cookies guardadas antes del logout y abrir `/web/index.php/dashboard/index`.
   - espera: la URL termina en `/auth/login`, se ve el botón «Login» y no se ve el encabezado «Dashboard».

#### 3.1. Abrir el Dashboard sin sesión redirige al login

**Archivo:** `tests/login/protected-route-redirects-to-login.spec.ts`
**Estado inicial:** sin sesión
**Datos:** ninguno
**Riesgo:** una ruta interna es accesible sin autenticar o muestra datos del Dashboard a un visitante anónimo.
**Tag:** `@regression`

**Pasos:**

1. Navegar directamente a `/web/index.php/dashboard/index`.
   - espera: la URL termina en `/auth/login`.
   - espera: se ve el botón «Login» y no se ve el encabezado «Dashboard».

### 4. Recuperar contraseña

#### 4.1. «Forgot your password?» abre la pantalla «Reset Password»

**Archivo:** `tests/login/forgot-password-opens-reset-page.spec.ts`
**Estado inicial:** sin sesión
**Datos:** ninguno
**Riesgo:** el enlace está roto o lleva a una pantalla distinta de la de restablecimiento.
**Tag:** ninguno
**Nota de locator:** «Forgot your password?» es un `<p>` clicable sin rol de enlace, así que se localiza con `getByText`. Es una excepción justificada a la convención de usar `getByRole` en elementos interactivos.

**Pasos:**

1. Abrir la pantalla de login y pulsar «Forgot your password?».
   - espera: la URL termina en `/auth/requestPasswordResetCode`.
   - espera: se ve el encabezado «Reset Password», el campo «Username» y los botones «Cancel» y «Reset Password».
   - espera: se ve el texto «Please enter your username to identify your account to reset your password».

## Datos de prueba

| Archivo                | Estado | Claves y valores propuestos                                                                                                                                                                                                                |
| ---------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `data/login/user.json` | nuevo  | `invalid.userName`: `"usuario.inexistente"`; `invalid.password`: `"clave-incorrecta-123"`; `invalid.whitespaceUserName`: `"   "` (tres espacios). Ninguna clave debe ser única por ejecución: no se crea ningún registro en la aplicación. |

Las credenciales válidas no van en `data/`: se obtienen con `getCredentials()`. Los textos fijos de la UI («Invalid credentials», «Required», «Reset Password», encabezados) y las rutas (`/auth/login`, `/dashboard/index`, `/auth/requestPasswordResetCode`) van en los Page Objects; no dependen de los valores ingresados.

## Casos descartados

| Escenario                                                                | Motivo                                                                                                                |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| 1.4. Con «Username» lleno y «Password» vacío solo se exige la contraseña | Misma clase de equivalencia que 1.3 (campo obligatorio vacío).                                                        |
| 1.6. El campo «Password» enmascara lo que se escribe                     | Solo comprueba un atributo HTML fijo.                                                                                 |
| 1.8. Usuario inexistente con contraseña válida                           | Misma clase de equivalencia que 1.2 (el usuario no existe), y obligaría a enviar la contraseña real con otro usuario. |
| 1.9. El mensaje «Required» desaparece al completar el campo              | Comportamiento visual del formulario, de bajo riesgo.                                                                 |
| 2.1. «Logout» devuelve a la pantalla de login                            | Fusionado en 2.2, que ya pasa por esos pasos.                                                                         |
| 3.2. Tras autenticarse se vuelve a la ruta interna solicitada            | El comportamiento se observó una sola vez y no está confirmado que sea estable.                                       |
| 4.2. «Cancel» vuelve a la pantalla de login                              | Navegación simple y de bajo riesgo.                                                                                   |
| 4.3. Enviar la recuperación con «Username» vacío                         | Misma clase de validación que 1.3 (campo obligatorio vacío).                                                          |
| 4.4. Enviar la recuperación con un usuario inexistente                   | Envía una solicitud real en un demo compartido.                                                                       |

# Login: plan de pruebas

## Resumen

Pantalla de inicio de sesión de OrangeHRM (`/web/index.php/auth/login`): formulario «Username» / «Password» con botón «Login», enlace «Forgot your password?» y flujo de recuperación (`/auth/requestPasswordResetCode`). Todos los escenarios empiezan sin sesión. El logout queda fuera (va en otro plan).

## Escenarios

### 1. Inicio de sesión

**Seed:** `tests/seed.spec.ts`

#### 1.1. Login válido

**Archivo:** `tests/login/valid-login.spec.ts`
**Estado inicial:** sin sesión
**Datos:** credenciales de `getCredentials()` (`utils/credentials.ts`), no van en `data/`

**Pasos:**

1. Abrir la pantalla de login.
   - espera: se ve el título «Login» y los campos «Username» y «Password».
2. Completar «Username» y «Password» con los valores de `getCredentials()`.
3. Pulsar el botón «Login».
   - espera: la URL contiene `/dashboard/index` y se ve el título «Dashboard» (`login.expected.dashboardUrl`, `login.expected.dashboardTitle`).

#### 1.2. Credenciales inválidas: usuario y contraseña inexistentes

**Archivo:** `tests/login/invalid-credentials.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.invalid.unknownUser` en `data/login/login.json`

**Pasos:**

1. Abrir la pantalla de login.
2. Completar «Username» con `login.invalid.unknownUser.username` y «Password» con `login.invalid.unknownUser.password`.
3. Pulsar «Login».
   - espera: aparece la alerta con el texto `login.expected.invalidCredentialsMessage` («Invalid credentials»).
   - espera: la URL sigue en `/auth/login` y el botón «Login» sigue visible.

#### 1.3. Usuario válido con contraseña incorrecta

**Archivo:** `tests/login/wrong-password.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.invalid.wrongPassword` en `data/login/login.json` (el usuario válido sale de `getCredentials().user`; la contraseña incorrecta va en datos)

**Pasos:**

1. Abrir la pantalla de login.
2. Completar «Username» con el usuario de `getCredentials()` y «Password» con `login.invalid.wrongPassword.password`.
3. Pulsar «Login».
   - espera: aparece la alerta «Invalid credentials» (`login.expected.invalidCredentialsMessage`).
   - espera: la URL sigue en `/auth/login`.

#### 1.4. Usuario incorrecto con contraseña válida

**Archivo:** `tests/login/wrong-username.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.invalid.wrongUsername` en `data/login/login.json` (la contraseña sale de `getCredentials().pass`)

**Pasos:**

1. Abrir la pantalla de login.
2. Completar «Username» con `login.invalid.wrongUsername.username` y «Password» con la contraseña de `getCredentials()`.
3. Pulsar «Login».
   - espera: aparece la alerta «Invalid credentials».
   - espera: la URL sigue en `/auth/login`.

### 2. Validaciones de campos

**Seed:** `tests/seed.spec.ts`

#### 2.1. Ambos campos vacíos

**Archivo:** `tests/login/empty-fields.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.expected.requiredMessage`

**Pasos:**

1. Abrir la pantalla de login.
2. Pulsar «Login» sin completar nada.
   - espera: bajo «Username» y bajo «Password» se muestra «Required» (dos mensajes).
   - espera: la URL sigue en `/auth/login` y no aparece la alerta «Invalid credentials».

#### 2.2. Solo «Username» vacío

**Archivo:** `tests/login/empty-username.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.invalid.emptyUsername` en `data/login/login.json`

**Pasos:**

1. Abrir la pantalla de login.
2. Completar «Password» con `login.invalid.emptyUsername.password`.
3. Pulsar «Login».
   - espera: «Required» visible bajo «Username» y ausente bajo «Password».
   - espera: la URL sigue en `/auth/login`.

#### 2.3. Solo «Password» vacío

**Archivo:** `tests/login/empty-password.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.invalid.emptyPassword` en `data/login/login.json`

**Pasos:**

1. Abrir la pantalla de login.
2. Completar «Username» con `login.invalid.emptyPassword.username`.
3. Pulsar «Login».
   - espera: «Required» visible bajo «Password» y ausente bajo «Username».
   - espera: la URL sigue en `/auth/login`.

#### 2.4. Username solo con espacios

**Archivo:** `tests/login/whitespace-username.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.invalid.whitespaceUsername` en `data/login/login.json`

**Pasos:**

1. Abrir la pantalla de login.
2. Completar «Username» con `login.invalid.whitespaceUsername.username` (solo espacios) y «Password» con `login.invalid.whitespaceUsername.password`.
3. Pulsar «Login».
   - espera: «Required» visible bajo «Username» (el valor con solo espacios se trata como vacío).
   - espera: la URL sigue en `/auth/login`.

#### 2.5. El mensaje «Required» desaparece al completar el campo

**Archivo:** `tests/login/required-message-clears.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.invalid.emptyUsername`

**Pasos:**

1. Abrir la pantalla de login y pulsar «Login» sin datos.
   - espera: dos mensajes «Required».
2. Completar «Password» con `login.invalid.emptyUsername.password`.
   - espera: el «Required» de «Password» desaparece y el de «Username» permanece.

#### 2.6. Campo «Password» enmascarado

**Archivo:** `tests/login/password-masked.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.invalid.unknownUser`

**Pasos:**

1. Abrir la pantalla de login.
2. Completar «Password» con `login.invalid.unknownUser.password`.
   - espera: el campo «Password» tiene el atributo `type` igual a `password` y conserva el valor ingresado.

### 3. Recuperación de contraseña

**Seed:** `tests/seed.spec.ts`

#### 3.1. Abrir el formulario de recuperación

**Archivo:** `tests/login/forgot-password-navigation.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.expected.resetPasswordUrl`, `login.expected.resetPasswordTitle`

**Pasos:**

1. Abrir la pantalla de login.
2. Pulsar el enlace «Forgot your password?».
   - espera: la URL contiene `/auth/requestPasswordResetCode`.
   - espera: se ve el encabezado «Reset Password», el campo «Username» y los botones «Cancel» y «Reset Password».

#### 3.2. Cancelar la recuperación vuelve al login

**Archivo:** `tests/login/forgot-password-cancel.spec.ts`
**Estado inicial:** sin sesión
**Datos:** ninguno

**Pasos:**

1. Abrir la pantalla de login y pulsar «Forgot your password?».
2. Pulsar «Cancel».
   - espera: la URL vuelve a `/auth/login` y se ve el botón «Login».

#### 3.3. Recuperación con «Username» vacío

**Archivo:** `tests/login/forgot-password-empty.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.expected.requiredMessage`

**Pasos:**

1. Abrir la pantalla de login y pulsar «Forgot your password?».
2. Pulsar «Reset Password» sin completar «Username».
   - espera: «Required» visible bajo «Username».
   - espera: la URL sigue en `/auth/requestPasswordResetCode`.

#### 3.4. Recuperación con usuario inexistente

**Archivo:** `tests/login/forgot-password-unknown-user.spec.ts`
**Estado inicial:** sin sesión
**Datos:** `login.invalid.unknownUser` (campo `username`) y `login.expected.resetFailureTitle`

**Pasos:**

1. Abrir la pantalla de login y pulsar «Forgot your password?».
2. Completar «Username» con `login.invalid.unknownUser.username`.
3. Pulsar «Reset Password».
   - espera: la URL contiene `/auth/sendPasswordResetFailure`.
   - espera: se ve el encabezado `login.expected.resetFailureTitle` («Reset password link was not sent»).

## Datos de prueba

Nota: no se planifica la recuperación con un usuario real, porque podría enviar correos desde la demo pública.

| Archivo                 | Estado | Claves y valores propuestos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data/login/login.json` | nuevo  | `invalid.unknownUser.username`: "usuario_inexistente_qa", `invalid.unknownUser.password`: "clave_invalida_qa"; `invalid.wrongPassword.password`: "clave_incorrecta_qa"; `invalid.wrongUsername.username`: "usuario_incorrecto_qa"; `invalid.emptyUsername.password`: "clave_cualquiera"; `invalid.emptyPassword.username`: "usuario_cualquiera"; `invalid.whitespaceUsername.username`: " ", `invalid.whitespaceUsername.password`: "clave_cualquiera"; `expected.invalidCredentialsMessage`: "Invalid credentials"; `expected.requiredMessage`: "Required"; `expected.dashboardUrl`: "/dashboard/index"; `expected.dashboardTitle`: "Dashboard"; `expected.resetPasswordUrl`: "/auth/requestPasswordResetCode"; `expected.resetPasswordTitle`: "Reset Password"; `expected.resetFailureTitle`: "Reset password link was not sent". Ninguna clave necesita ser única por ejecución (no se crean registros). |

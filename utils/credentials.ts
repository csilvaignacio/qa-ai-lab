export type Credentials = { user: string; pass: string };

/**
 * Lee las credenciales de las variables de entorno y falla con un mensaje claro si faltan.
 */
export function getCredentials(): Credentials {
  const user = process.env.USER_NAME;
  const pass = process.env.PASSWORD;

  if (!user || !pass) {
    throw new Error(
      'Faltan USER_NAME o PASSWORD. Copia env-files/.env.example a env-files/.env o configúralos en tu CI.'
    );
  }

  return { user, pass };
}

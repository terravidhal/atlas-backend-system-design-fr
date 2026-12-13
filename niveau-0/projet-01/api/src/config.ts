export function urlPubliqueDeBase(): string {
  return (process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000').replace(
    /\/+$/,
    '',
  );
}

export function urlCourteDeBase(): string {
  return (process.env.PUBLIC_SHORT_BASE_URL ?? 'https://sho.rt').replace(
    /\/+$/,
    '',
  );
}

export function limiteCorpsRequete(): string {
  return process.env.BODY_LIMIT ?? '8kb';
}

export function portHttp(): number {
  const port = Number(process.env.PORT ?? 3000);
  return Number.isInteger(port) && port > 0 ? port : 3000;
}

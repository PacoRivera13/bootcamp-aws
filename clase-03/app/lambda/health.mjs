// La configuración se lee de variables de entorno simples, con valores por defecto.
// No se parsea nada al cargar el módulo: un error ahí tumba el INIT y toda invocación da 500.
export const handler = async () => ({
  statusCode: 200,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    ok: true,
    service: process.env.SERVICE_NAME ?? 'studynotes',
    class: process.env.CLASS_NAME ?? 'unknown',
    time: new Date().toISOString(),
  }),
});

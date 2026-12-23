// Ajustes del proyecto. Las credenciales de Firebase van en firebase-config.js.
/** Actividades de «momento especial»: las notas guardadas entonces se pueden filtrar. */
export const SPECIAL_LABELS = ['Pidiendo un deseo', 'Escribiendo una carta', 'Cuidando mis ponis',
  // nombres anteriores: hay notas guardadas con ellos
  'Escribiendo una carta secreta', 'Limpiando la colección de ponis'];

export const CONFIG = {
  // Cada cuánto cambia sola la actividad del personaje (milisegundos).
  activityEveryMs: 45000,
};

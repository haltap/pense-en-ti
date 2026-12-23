// Momento del día y clima de la ventana.
// El momento sale de la hora real. El clima en automático es «inventado» pero
// estable (depende de la fecha y la franja), salvo que se pida el real (Open-Meteo).

import { noise } from './pixel.js';

export const TIMES = [
  { id: 'auto', label: 'Automático', icon: 'auto' },
  { id: 'amanecer', label: 'Amanecer', icon: 'sunset' },
  { id: 'dia', label: 'Mañana', icon: 'sun' },
  { id: 'atardecer', label: 'Atardecer', icon: 'sunset' },
  { id: 'noche', label: 'Noche', icon: 'moon' },
];
export const SKY_STATES = [
  { id: 'auto', label: 'Automático', icon: 'auto' },
  { id: 'despejado', label: 'Despejado', icon: 'sun' },
  { id: 'nublado', label: 'Nublado', icon: 'cloud' },
  { id: 'lluvia', label: 'Lluvia', icon: 'rain' },
];

export function phaseFor(date) {
  const h = date.getHours() + date.getMinutes() / 60;
  if (h >= 5.5 && h < 8) return 'amanecer';
  if (h >= 8 && h < 16.5) return 'dia';
  if (h >= 16.5 && h < 19.25) return 'atardecer';
  return 'noche';
}

function simulatedSky(date) {
  const day = date.getFullYear() * 372 + date.getMonth() * 31 + date.getDate();
  const n = noise(day * 8 + Math.floor(date.getHours() / 3));
  return n < 0.18 ? 'lluvia' : n < 0.38 ? 'nublado' : 'despejado';
}

/** Devuelve { phase, sky } según lo elegido. */
export function resolveWeather(timeChoice, skyChoice, date, real) {
  return {
    phase: timeChoice === 'auto' ? phaseFor(date) : timeChoice,
    sky: skyChoice === 'auto' ? real?.sky ?? simulatedSky(date) : skyChoice,
  };
}

const position = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) return reject(new Error('sin geolocalización'));
  navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, maximumAge: 3600000 });
});

/** Consulta el clima actual. Las coordenadas se redondean (~11 km) antes de enviarlas. */
export async function fetchRealWeather() {
  const { coords } = await position();
  const url = 'https://api.open-meteo.com/v1/forecast'
    + `?latitude=${coords.latitude.toFixed(1)}&longitude=${coords.longitude.toFixed(1)}&current=weather_code`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`clima ${res.status}`);
  const code = (await res.json()).current.weather_code;
  // códigos WMO: 51-67 y 80-82 lluvia, 95-99 tormenta; 2-3 y 45-48 nubes o niebla
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return { sky: 'lluvia' };
  return { sky: code >= 2 ? 'nublado' : 'despejado' };
}

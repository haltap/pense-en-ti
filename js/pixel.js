// Primitivas de pixel art para <canvas>. Todo se dibuja con rectángulos en
// coordenadas enteras, así no aparece suavizado al escalar.

export const W = 192;
export const H = 144;
export const INK = '#2f1f1c';

export function painter(ctx) {
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  /** Elipse rellena, fila por fila. */
  const oval = (cx, cy, rx, ry, color) => {
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5))));
      rect(cx - half, cy + dy, half * 2 + 1, 1, color);
    }
  };

  /** Rectángulo con esquinas escalonadas. */
  const box = (x, y, w, h, color, r = 1) => {
    for (let i = 0; i < r; i++) {
      rect(x + r - i, y + i, w - 2 * (r - i), 1, color);
      rect(x + r - i, y + h - 1 - i, w - 2 * (r - i), 1, color);
    }
    rect(x, y + r, w, h - 2 * r, color);
  };

  /** Línea gruesa (brazos, patas, trípodes). */
  const line = (x0, y0, x1, y1, color, size = 1) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      rect(x0 + ((x1 - x0) * i) / steps - (size >> 1), y0 + ((y1 - y0) * i) / steps - (size >> 1), size, size, color);
    }
  };

  /** Sprite a partir de filas de texto y un mapa letra → color. */
  const map = (x, y, rows, colors) => {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (colors[row[i]]) rect(x + i, y + j, 1, 1, colors[row[i]]);
    });
  };

  return { ctx, rect, oval, box, line, map };
}

/** Completa un sprite simétrico a partir de su mitad izquierda. */
export const mirror = (half) => half.map((row) => row + [...row].reverse().join(''));

/** Pseudoaleatorio estable en [0,1): el mismo n siempre da el mismo valor. */
export const noise = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function layer() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  return { canvas, ...painter(canvas.getContext('2d')) };
}

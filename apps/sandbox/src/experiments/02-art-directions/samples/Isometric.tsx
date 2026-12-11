// Pastel isometric diorama: a floating island, faceted solids, hard flat shading, no outlines.
export function Isometric() {
  const left: [number, number, number][] = [];
  const right: [number, number, number][] = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) {
    if ((r + c) % 4 !== 0) left.push([4 + c * 11, 8 + r * 15, 1]);
    if ((r * 2 + c) % 3 !== 0) right.push([4 + c * 11, 8 + r * 15, 1]);
  }
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <rect width="400" height="300" fill="#f4d9d0" />
      <circle cx="200" cy="150" r="128" fill="#f9e7dd" />
      <circle cx="200" cy="150" r="88" fill="#fdf1e8" />
      <g>
        <polygon points="200,200 290,245 200,290 110,245" fill="#cfd8a9" />
        <polygon points="110,245 200,290 200,304 110,259" fill="#9aa87a" />
        <polygon points="200,290 290,245 290,259 200,304" fill="#7d8d63" />
        <polygon points="130,243 150,233 170,243 150,253" fill="#e8c4a0" />
        <g transform="translate(246 236)"><polygon points="0,-24 9,0 -9,0" fill="#6f9d7e" /><polygon points="0,-24 9,0 0,3" fill="#58856a" /></g>
        <g transform="translate(262 246)"><polygon points="0,-16 6,0 -6,0" fill="#85b392" /><polygon points="0,-16 6,0 0,2" fill="#6f9d7e" /></g>
        <polygon points="160,252 200,272 240,252 200,232" fill="#b9c590" />
        {/* tower: base diamond center (200,232)->tower footprint 80x40 */}
        <polygon points="160,232 200,252 200,112 160,92" fill="#e07a5f" />
        <polygon points="200,252 240,232 240,92 200,112" fill="#c4553f" />
        <polygon points="160,92 200,72 240,92 200,112" fill="#f2a58f" />
        <g transform="matrix(1 0.5 0 1 160 92)" fill="#fbe3d3">{left.map(([x, y], i) => <rect key={i} x={x} y={y} width="8" height="9" />)}</g>
        <g transform="matrix(1 -0.5 0 1 200 112)" fill="#f6c9b5">{right.map(([x, y], i) => <rect key={i} x={x} y={y} width="8" height="9" />)}</g>
        <polygon points="186,80 200,73 214,80 200,87" fill="#3d405b" />
        <polygon points="186,80 200,87 200,70 186,63" fill="#5b5f87" transform="translate(0 -10)" />
        <polygon points="200,87 214,80 214,63 200,70" fill="#3d405b" transform="translate(0 -10)" />
        <polygon points="186,70 200,63 214,70 200,77" fill="#81849f" transform="translate(0 -10)" />
      </g>
    </svg>
  );
}

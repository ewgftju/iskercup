// Feathered ellipses stay on the hardwood as a player jumps or the ball leaves a hand.
const segments = 16;
const circle = Array.from({ length: segments + 1 }, (_, i) => {
  const angle = (i * Math.PI * 2) / segments;
  return [Math.cos(angle), Math.sin(angle)];
});
export function createContactShadows() {
  const count = 11 * segments * 3;
  const vertices = new Float32Array(count * 7);
  let cursor = 0;
  function vertex(x, z, alpha) {
    vertices[cursor++] = x;
    vertices[cursor++] = z;
    vertices[cursor++] = .054;
    vertices[cursor++] = .08;
    vertices[cursor++] = .13;
    vertices[cursor++] = .11;
    vertices[cursor++] = alpha;
  }
  function ellipse(x, z, length, width, opacity) {
    for (let i = 0; i < segments; i++) {
      vertex(x, z, opacity);
      for (let k = i; k <= i + 1; k++) {
        const [u, v] = circle[k];
        vertex(x + u * length - v * width * .32, z + u * length * .34 + v * width, 0);
      }
    }
  }
  return { vertices, count, update(play) {
    cursor = 0;
    for (const p of play.players) {
      ellipse(p.x + .24, p.z + .12, .67 + p.jump * .13, .32, .52 - p.jump * .18);
    }
    const { x, z, h } = play.ball;
    ellipse(x + h * .15, z + h * .08, .16 + h * .035, .13 + h * .022, .45 / (1 + h * .48));
  } };
}

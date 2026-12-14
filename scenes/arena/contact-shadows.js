// Feathered ellipses stay on the hardwood as a player jumps or the ball leaves a hand.
const segments = 16;
const circle = Array.from({ length: segments + 1 }, (_, i) => {
  const angle = (i * Math.PI * 2) / segments;
  return [Math.cos(angle), Math.sin(angle)];
});
export function createContactShadows() {
  const count = 31 * segments * 3;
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
  function ellipse(x, z, length, width, opacity, yaw = .46) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let i = 0; i < segments; i++) {
      vertex(x, z, opacity);
      for (let k = i; k <= i + 1; k++) {
        const [u, v] = circle[k];
        vertex(x + u * length * c - v * width * s, z + u * length * s + v * width * c, 0);
      }
    }
  }
  return { vertices, count, update(play) {
    cursor = 0;
    for (const p of play.players) {
      ellipse(p.x + .29, p.z + .16, .82 + p.jump * .13, .35, .42 - p.jump * .18);
      for (const foot of p.feet) {
        const lift = foot.lift + p.jump;
        ellipse(foot.x + .06 * Math.cos(foot.yaw) + lift * .44,
          foot.z + .06 * Math.sin(foot.yaw) + lift * .26,
          .285 + lift * .2, .143 + lift * .16, .64 / (1 + lift * 11), foot.yaw);
      }
    }
    const { x, z, h } = play.ball;
    ellipse(x + h * .15, z + h * .08, .16 + h * .035, .13 + h * .022, .45 / (1 + h * .48));
  } };
}

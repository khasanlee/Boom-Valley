// Игровой цикл с фиксированным шагом физики.
// Физика всегда считается шагами по fixedDt — поведение не зависит от частоты кадров монитора.
// Отрисовка — один раз за кадр браузера.

export function startGameLoop({ update, render, fixedDt }) {
  let last = performance.now();
  let accumulator = 0;
  let frameId = 0;

  function frame(now) {
    // Ограничиваем шаг: если вкладка была свёрнута, не «догоняем» минуты физики разом.
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    accumulator += dt;

    while (accumulator >= fixedDt) {
      update(fixedDt);
      accumulator -= fixedDt;
    }

    render(dt);
    frameId = requestAnimationFrame(frame);
  }

  frameId = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(frameId);
}

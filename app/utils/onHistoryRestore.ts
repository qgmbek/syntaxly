// Scroll restoration can happen after a route's effects have run.
export function onHistoryRestore(update: () => void) {
  let frame = 0;
  let timer = 0;

  const restore = () => {
    update();
    if (frame) cancelAnimationFrame(frame);
    if (timer) window.clearTimeout(timer);
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    });
    timer = window.setTimeout(() => {
      timer = 0;
      update();
    }, 150);
  };

  window.addEventListener("pageshow", restore);
  window.addEventListener("popstate", restore);
  restore();

  return () => {
    window.removeEventListener("pageshow", restore);
    window.removeEventListener("popstate", restore);
    if (frame) cancelAnimationFrame(frame);
    if (timer) window.clearTimeout(timer);
  };
}

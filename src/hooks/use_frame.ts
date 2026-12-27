import { useEffect, useEffectEvent } from 'react';

/** Runs `draw` before every repaint, for things that change too often to re-render. */
export function useFrame(draw: () => void) {
  const onFrame = useEffectEvent(draw);
  useEffect(() => {
    let request = requestAnimationFrame(function update() {
      onFrame();
      request = requestAnimationFrame(update);
    });
    return () => cancelAnimationFrame(request);
  }, []);
}

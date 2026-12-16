export function initWorkPreview() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cards = document.querySelectorAll<HTMLElement>('.work-card');
  cards.forEach((card) => {
    if (card.dataset.previewInit) return;
    const video = card.querySelector<HTMLVideoElement>('video.work-card-preview');
    if (!video) return;
    card.dataset.previewInit = '1';

    const start = () => {
      if (video.currentTime > 0.05) {
        try {
          video.currentTime = 0;
        } catch (error) {}
      }
      const playing = video.play();
      if (playing) playing.catch(() => {});
      card.classList.add('is-previewing');
    };

    const stop = () => {
      card.classList.remove('is-previewing');
      if (!video.paused) video.pause();
      try {
        video.currentTime = 0;
      } catch (error) {}
    };

    card.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') start();
    });
    card.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse') stop();
    });
    card.addEventListener('focusin', start);
    card.addEventListener('focusout', stop);
  });
}

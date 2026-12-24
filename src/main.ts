import './styles/main.css';

const mount = document.querySelector<HTMLDivElement>('#app');

if (!mount) {
  throw new Error('Could not find #app element in index.html');
}

const loading = document.querySelector<HTMLElement>('#loading');

async function start(root: HTMLElement) {
  try {
    const { Application } = await import('./core/Application');
    const app = new Application(root);
    await app.start();
    requestAnimationFrame(() => {
      root.inert = false;
      if (!loading) return;
      loading.classList.add('ready');
      const fade = loading
        .getAnimations()
        .map((animation) => animation.finished);
      void Promise.allSettled(fade).then(() => loading.remove());
    });
  } catch (error) {
    console.error('[OORU] Failed to start:', error);
    loading?.remove();
    root.inert = false;
    const message = document.createElement('p');
    message.className = 'error';
    message.textContent = 'Could not start the 3D scene: ' + String(error);
    root.replaceChildren(message);
  }
}

void start(mount);

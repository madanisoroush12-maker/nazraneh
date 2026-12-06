// Set before first paint. CSS releases the entrance even if the story script cannot run.
try {
 if (!location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches && !sessionStorage.getItem('nazraneh-film-seen')) {
  document.documentElement.classList.add('film-loading');
 }
} catch {}

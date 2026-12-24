// Shared dropdown dismissal for every ToolForge page.
// Capture scroll events from the document as well as nested scroll containers.
(() => {
  const closeDropdowns = () => {
    document.querySelectorAll('.nav-dropdown[open]').forEach((dropdown) => {
      dropdown.removeAttribute('open');
    });
  };

  document.addEventListener('scroll', closeDropdowns, { capture: true, passive: true });
  window.addEventListener('scroll', closeDropdowns, { passive: true });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDropdowns();
  });
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element) || !event.target.closest('.nav-dropdown')) {
      closeDropdowns();
    }
  });
})();

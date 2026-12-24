// Assign one anonymous, page-scoped visitor to a Vercel Flags experiment.
// No visitor ID is persisted in cookies, localStorage, or sessionStorage.
(() => {
  const language = document.documentElement.lang === 'nl' ? 'nl' : 'en';
  const visitorId = window.crypto?.randomUUID?.()
    || `tf-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const applyVariant = variant => {
    const safeVariant = variant === 'challenger' ? 'challenger' : 'control';
    window.toolforgeExperiment = { key: 'homepage-hero-copy', variant: safeVariant };

    let values = document.querySelector('script[data-flag-values]');
    if (!values) {
      values = document.createElement('script');
      values.type = 'application/json';
      values.setAttribute('data-flag-values', '');
      document.head.appendChild(values);
    }
    values.textContent = JSON.stringify({ 'homepage-hero-copy': safeVariant });

    if (safeVariant === 'challenger') {
      const headline = document.querySelector('[data-experiment-headline]');
      const cta = document.querySelector('[data-experiment-cta]');
      if (headline) {
        headline.innerHTML = language === 'nl'
          ? 'Meer tijd voor je bedrijf.<br><span class="gradient-text">Minder handmatig werk.</span>'
          : 'Run your business.<br><span class="gradient-text">Not the busywork.</span>';
      }
      if (cta?.firstChild) {
        cta.firstChild.textContent = language === 'nl'
          ? 'Ontdek wat er slimmer kan '
          : 'Find the right tool for my business ';
      }
    }

    if (typeof window.va === 'function') {
      window.va('event', {
        name: 'Homepage Hero Experiment Viewed',
        data: { experiment: 'homepage-hero-copy', variant: safeVariant, language }
      });
    }
  };

  fetch('/api/hero-experiment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ visitorId })
  })
    .then(response => {
      if (!response.ok) throw new Error('Experiment evaluation unavailable');
      return response.json();
    })
    .then(result => applyVariant(result.variant))
    .catch(() => applyVariant('control'));
})();

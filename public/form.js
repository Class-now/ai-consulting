(() => {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    status.textContent = '送信しています…';
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'failed');
      form.reset();
      status.textContent = '送信しました。内容を拝見してご返信します。';
    } catch {
      status.textContent = '送信できませんでした。お手数ですが、shotaro.takakura@gmail.comへ直接お送りください。';
    } finally {
      button.disabled = false;
    }
  });
})();

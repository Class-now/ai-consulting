(() => {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  if (!form) return;
  const say = (ja, en) => { status.textContent = document.documentElement.lang === 'en' ? en : ja; };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    say('送信しています…', 'Sending…');
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'failed');
      form.reset();
      say('送信しました。内容を拝見してご返信します。', 'Sent. I will reply by email.');
    } catch {
      say('送信できませんでした。お手数ですが、shotaro.takakura@gmail.comへ直接お送りください。', 'Could not send. Please email shotaro.takakura@gmail.com.');
    } finally {
      button.disabled = false;
    }
  });
})();

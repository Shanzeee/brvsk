(() => {
  const form = document.getElementById('contact-form');
  const { message, email, website, privacy } = form.elements;
  const directEmail = document.getElementById('direct-email');
  const formStatus = document.getElementById('form-status');
  const emailStatus = document.getElementById('email-status');

  function clearStatus(status) {
    status.textContent = '';
    document.getElementById(status.id + '-fallback')?.remove();
  }

  async function copy(text, status, confirmation) {
    clearStatus(status);
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = confirmation;
    } catch {
      status.textContent = 'Nie mam dostępu do schowka. Skopiuj zaznaczony tekst ręcznie.';
      const field = document.createElement('textarea');
      field.id = status.id + '-fallback';
      field.className = 'copy-fallback';
      field.readOnly = true;
      field.rows = 1;
      field.setAttribute('aria-label', 'Tekst do skopiowania');
      field.setAttribute('aria-describedby', status.id);
      field.value = text;
      status.after(field);
      field.focus();
      field.select();
    }
  }

  form.addEventListener('input', ({ target }) => {
    clearStatus(formStatus);
    if (target.hasAttribute('aria-invalid')) setError(target, '');
  });

  document.getElementById('copy-email').addEventListener('click', () => {
    copy(directEmail.textContent.trim(), emailStatus, 'Adres e-mail skopiowany.');
  });

  const submit = form.querySelector('button[type="submit"]');
  const label = submit.querySelector('span');

  function setError(field, error) {
    const hint = document.getElementById(field.name + '-error');
    hint.textContent = error;
    hint.hidden = !error;
    if (error) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  form.noValidate = true;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    clearStatus(formStatus);
    const invalidMessage = !message.value.trim() || message.value.length > 5000;
    const invalidEmail = !email.validity.valid || !/^[a-z0-9._%+'-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email.value.trim());
    setError(message, invalidMessage ? 'Wpisz wiadomość do 5000 znaków.' : '');
    setError(email, invalidEmail ? 'Podaj poprawny adres e-mail, np. anna@firma.pl.' : '');
    setError(privacy, privacy.checked ? '' : 'Potwierdź zapoznanie się z zasadami przetwarzania danych.');
    const firstInvalid = form.querySelector('[aria-invalid="true"]');
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    submit.disabled = privacy.disabled = true;
    message.readOnly = email.readOnly = true;
    label.textContent = 'Wysyłanie…';
    formStatus.classList.remove('failed');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message.value.trim(), email: email.value.trim(), website: website.value, privacy: privacy.checked }),
        signal: controller.signal
      });
      const data = await response.json().catch(() => null);
      if (response.ok && data?.ok === true) {
        form.reset();
        formStatus.textContent = 'Dziękuję za wiadomość! Odpowiem na podany adres e-mail.';
      } else {
        formStatus.classList.add('failed');
        formStatus.textContent = response.status === 429
          ? 'Zbyt wiele prób. Spróbuj ponownie za minutę.'
          : 'Wysyłka jest teraz niedostępna. Napisz bezpośrednio na ' + directEmail.textContent + '.';
      }
    } catch {
      formStatus.classList.add('failed');
      formStatus.textContent = 'Nie udało się potwierdzić wysyłki. Sprawdź połączenie lub napisz na ' + directEmail.textContent + '.';
    } finally {
      clearTimeout(timeout);
      submit.disabled = privacy.disabled = false;
      message.readOnly = email.readOnly = false;
      label.textContent = 'Wyślij wiadomość';
    }
  });
  submit.disabled = false;
})();

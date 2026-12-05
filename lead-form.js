(() => {
  const consentPage = 'personal-data-consent.html';
  const attachmentTypes = /\.(?:jpe?g|png|webp|heic|heif|pdf)$/i;
  const maxFiles = 3;
  const maxBytes = 10 * 1024 * 1024;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  const config = window.YargaLeadConfig ?? {};
  const trackingKeys = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','yclid'];
  const contactLabel = 'Отправить заявку';
  function getEndpoint(){
    if (!window.isSecureContext || !config.endpoint || !config.consentVersion) return null;
    try {
      const url = new URL(config.endpoint, location.origin);
      return url.origin === location.origin && /^https?:$/.test(url.protocol) ? url : null;
    } catch { return null; }
  }
  const endpoint = getEndpoint();
  const submitLabel = endpoint ? contactLabel : 'Проверить заявку';
  function attribution(){
    const search = new URLSearchParams(location.search);
    const campaign = Object.fromEntries(trackingKeys.filter(key=>search.has(key)).map(key=>[key,search.get(key).slice(0,200)]));
    const current = { ...campaign, landing_path:location.pathname };
    try {
      const key = 'yarga-campaign';
      const saved = sessionStorage.getItem(key);
      if (Object.keys(campaign).length || !saved) sessionStorage.setItem(key,JSON.stringify(current));
      return !Object.keys(campaign).length && saved ? JSON.parse(saved) : current;
    } catch { return current; }
  }
  const campaign = endpoint ? attribution() : {};

  function markup(contact = {}, {callback = false, compact = false, choices = ''} = {}) {
    const extras = `<label>Комментарий <small>необязательно</small><textarea name="comment" rows="2" maxlength="1500" placeholder="Например, размеры или ссылка на понравившуюся мебель">${esc(contact.comment)}</textarea></label>
      <label>Фото или документы <small>необязательно</small>
        <input name="attachments" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.heic,.heif,.pdf">
        <small>До 3 файлов JPG, PNG, WebP, HEIC или PDF. Общий размер — до 10 МБ.</small>
      </label>
      <div class="lead-attachments" data-lead-attachments hidden><ul aria-label="Выбранные файлы"></ul><button class="text-button" type="button" data-lead-clear>Убрать файлы</button></div>`;
    const attachments = compact ? `<details class="lead-extras" ${contact.comment || contact.files?.length ? 'open' : ''}><summary>Добавить комментарий или файл</summary><div class="lead-fields">${extras}</div></details>` : extras;
    const recap = choices ? `<details class="lead-extras lead-recap"><summary>Проверить ответы квиза</summary>${choices}</details>` : '';
    return `<form class="lead-form" data-lead-form method="dialog" enctype="multipart/form-data"${callback ? ' aria-label="Заявка на обратный звонок"' : ''}>
      <div data-lead-fields>
        <input type="hidden" name="website" value="">
        <div class="lead-fields">
          <label>Ваше имя<input name="name" type="text" autocomplete="name" placeholder="Как к вам обращаться" maxlength="80" value="${esc(contact.name)}" required></label>
          <label>Телефон<input name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+7 900 000-00-00" maxlength="32" value="${esc(contact.phone)}" required></label>
          ${callback ? '' : attachments}
        </div>
        ${recap}
        <div class="lead-consent">
          <label><input type="checkbox" name="consent" ${contact.consent ? 'checked' : ''} required><span>Я даю <a href="${consentPage}" target="_blank" rel="noopener">согласие на обработку персональных данных</a> ООО «ЯРГА» для ответа на мою заявку.</span></label>
          <a class="lead-policy" href="personal-data-policy.html" target="_blank" rel="noopener">Политика обработки персональных данных</a>
        </div>
        <button class="button button-primary lead-submit" type="submit">${submitLabel}</button>
        <p class="lead-error" data-lead-error role="alert"></p>
        ${endpoint ? '' : '<p class="lead-note">Демонстрация формы. Данные остаются в браузере.</p>'}
      </div>
      <div class="lead-preview" data-lead-preview tabindex="-1" hidden>
        <strong>${endpoint ? 'Заявка отправлена' : 'Данные проверены'}</strong>
        <p>${endpoint ? 'Свяжемся с вами по указанному номеру.' : 'Отправка станет доступна после запуска сайта.'}</p>
      </div>
      <p class="lead-chat">Предпочитаете написать? <a data-lead-chat="telegram" target="_blank" rel="noopener noreferrer">Telegram</a> или <a data-lead-chat="max" target="_blank" rel="noopener noreferrer">MAX</a>.</p>
    </form>`;
  }

  function normalizePhone(value) {
    const raw = value.trim();
    if (!/^\+?[\d\s().-]+$/.test(raw)) return '';
    let digits = raw.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15 || /^([0-9])\1+$/.test(digits)) return '';
    if (!raw.startsWith('+') && digits.length === 10) digits = `7${digits}`;
    if (!raw.startsWith('+') && digits.length === 11 && digits.startsWith('8')) digits = `7${digits.slice(1)}`;
    return `+${digits}`;
  }

  function attachmentError(files) {
    if (files.length > maxFiles) return 'Выберите не больше трёх файлов.';
    if (files.some(file => !attachmentTypes.test(file.name))) return 'Выберите фото или PDF в одном из указанных форматов.';
    if (files.some(file => file.size === 0)) return 'В списке есть пустой файл. Выберите другой файл.';
    if (files.reduce((total, file) => total + file.size, 0) > maxBytes) return 'Общий размер файлов превышает 10 МБ.';
    return '';
  }

  function bind(form, {files = [], context, onPreview} = {}) {
    const {name, phone, attachments} = form.elements;
    const selection = form.querySelector('[data-lead-attachments]');
    const list = selection?.querySelector('ul');
    const preview = form.querySelector('[data-lead-preview]');
    const fields = form.querySelector('[data-lead-fields]');
    const button = form.querySelector('.lead-submit');
    const error = form.querySelector('[data-lead-error]');
    let attemptId, pending = false;
    const clearError = () => { error.textContent = ''; attemptId = undefined; };
    form.addEventListener('input',clearError);
    form.addEventListener('change',clearError);
    form.querySelector('[data-lead-chat="telegram"]').href = window.YargaContact.telegramUrl;
    form.querySelector('[data-lead-chat="max"]').href = window.YargaContact.maxUrl;

    function updateAttachments() {
      if (!attachments) return;
      const chosen = Array.from(attachments.files);
      attachments.setCustomValidity(attachmentError(chosen));
      list.replaceChildren(...chosen.map(file => {
        const item = document.createElement('li');
        item.textContent = file.name;
        return item;
      }));
      list.hidden = chosen.length < 2;
      selection.hidden = chosen.length === 0;
    }

    if (attachments && files.length) {
      const transfer = new DataTransfer();
      files.forEach(file => transfer.items.add(file));
      attachments.files = transfer.files;
      updateAttachments();
    }

    name.addEventListener('input', () => name.setCustomValidity(''));
    phone.addEventListener('input', () => phone.setCustomValidity(''));
    attachments?.addEventListener('change', () => {
      updateAttachments();
      attachments.reportValidity();
    });
    form.querySelector('[data-lead-clear]')?.addEventListener('click', () => {
      attachments.value = '';
      clearError();
      updateAttachments();
      attachments.focus();
    });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (pending) return;
      name.setCustomValidity(name.value.trim() ? '' : 'Введите ваше имя.');
      phone.setCustomValidity(normalizePhone(phone.value) ? '' : 'Введите телефон с кодом страны или 10 цифр российского номера.');
      updateAttachments();
      if (!form.reportValidity()) return;

      if (endpoint) {
        const details = context?.() ?? {};
        const body = new FormData(form);
        body.set('name',name.value.trim());
        body.set('phone',normalizePhone(phone.value));
        body.delete('attachments');
        for (const file of attachments?.files ?? []) body.append('attachments[]', file, file.name);
        body.set('consent','1');
        body.set('consent_version',config.consentVersion);
        body.set('request_id',attemptId ??= crypto.randomUUID());
        body.set('page',location.pathname);
        body.set('context',JSON.stringify(details));
        body.set('attribution',JSON.stringify(campaign));

        error.textContent = '';
        pending = true;
        fields.inert = true;
        button.disabled = true;
        button.textContent = 'Отправляем…';
        form.setAttribute('aria-busy','true');
        try {
          const response = await fetch(endpoint,{method:'POST',body,headers:{Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(15000)});
          if (response.status === 413) {
            error.textContent = 'Файлы слишком большие. Уменьшите их размер или отправьте заявку без файлов.';
            return;
          }
          if (response.status === 429) {
            error.textContent = 'Слишком много заявок за короткое время. Попробуйте через 10 минут или напишите нам.';
            return;
          }
          if (!response.ok) throw new Error('Rejected');
          const result = await response.json();
          if (result.accepted !== true || typeof result.lead_id !== 'string' || !result.lead_id) throw new Error('Missing receipt');
          (window.dataLayer ??= []).push({event:'yarga_lead_accepted', lead_id:result.lead_id, form_type:details.kind,
            furniture_category:details.category, model_id:details.model, project_id:details.caseId});
        } catch {
          error.textContent = 'Заявку пока не удалось отправить. Попробуйте ещё раз или напишите нам в мессенджере.';
          return;
        } finally {
          pending = false;
          fields.inert = false;
          button.disabled = false;
          button.textContent = submitLabel;
          form.removeAttribute('aria-busy');
          if (error.textContent) button.focus();
        }
      }
      if (!form.isConnected) return;
      onPreview?.();
      form.reset();
      if (attachments) attachments.value = '';
      updateAttachments();
      fields.hidden = true;
      preview.hidden = false;
      preview.focus();
    });
  }

  window.YargaLeadForm = { markup, bind };
})();

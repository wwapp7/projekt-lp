/*
 * Landing page "Koordynator/ka zmiany" – projekt edukacyjny.
 * Wszystkie zdarzenia trafiają do window.dataLayer; tagi GA4 / Meta / Clarity
 * konfigurujecie w GTM (wyzwalacze typu "Zdarzenie niestandardowe").
 * Do dataLayer NIE trafiają żadne wartości wpisane w formularz.
 */
(function () {
  'use strict';

  window.dataLayer = window.dataLayer || [];
  function track(event, params) {
    window.dataLayer.push(Object.assign({ event: event }, params || {}));
  }

  var FORM_ID = 'lead-form';

  /* ---------- 1. Reklamy pop-up (6 kroków lejka wytrwałości) ----------
   * Kolejność jest stała: popup_step 1..6. Trigger opisuje, co wywołało
   * reklamę. closeDelay = ile sekund trzeba czekać, zanim da się zamknąć
   * (rośnie z każdym krokiem, żeby zwiększać koszt dalszej drogi).
   */
  var ADS = [
    { id: 'ad_kurs_excel',  brand: 'Arkuszownia',        title: 'Excel od zera w jeden weekend',            body: 'Kurs online: formuły, tabele przestawne i wykresy. Ucz się we własnym tempie.',      cta: 'Zobacz program kursu', closeDelay: 2 },
    { id: 'ad_buty',        brand: 'Stalówka',           title: 'Buty, w których przejdziesz całą zmianę',  body: 'Obuwie robocze z podnoskiem i wkładką amortyzującą. Dobierz rozmiar online.',       cta: 'Dobierz rozmiar',      closeDelay: 2 },
    { id: 'ad_cv',          brand: 'CVmistrz',           title: 'Twoje CV wygląda jak sprzed dekady?',      body: 'Kreator CV z gotowymi szablonami dla branży logistycznej.',                         cta: 'Popraw swoje CV',      closeDelay: 3 },
    { id: 'ad_kawa',        brand: 'Kawa Pierwsza Zmiana', title: 'Energia od 6:00 rano',                  body: 'Zestaw kaw do termosu z dostawą pod drzwi co miesiąc.',                             cta: 'Zamów zestaw',         closeDelay: 3 },
    { id: 'ad_aplikacja',   brand: 'Kariera+',           title: 'Zanim wyślesz zgłoszenie…',                body: 'Porównaj tę ofertę z innymi w aplikacji mobilnej. Powiadomienia o nowych ogłoszeniach.', cta: 'Pobierz aplikację', closeDelay: 4 },
    { id: 'ad_konkurencja', brand: 'Praca Od Zaraz',     title: 'Po co czekać na rekrutację?',              body: 'Oferty pracy bez rozmów kwalifikacyjnych. Wybierasz dziś, zaczynasz w poniedziałek.', cta: 'Przeglądaj oferty', closeDelay: 5 }
  ];

  var dialog   = document.getElementById('ad-dialog');
  var elBrand  = document.getElementById('ad-brand');
  var elTitle  = document.getElementById('ad-title');
  var elBody   = document.getElementById('ad-body');
  var elCta    = document.getElementById('ad-cta');
  var elNote   = document.getElementById('ad-note');
  var elClose  = document.getElementById('ad-close');

  var state = {
    passed: 0,        // ile reklam użytkownik już zamknął
    open: false,      // czy reklama jest na ekranie
    busy: false,      // czy trwa sekwencja reklam
    canClose: false,
    shownAt: 0,
    current: null,
    timer: null,
    onClosed: null
  };

  function showAd(trigger, onClosed) {
    var ad = ADS[state.passed];
    var step = state.passed + 1;
    state.current = { ad: ad, step: step, trigger: trigger };
    state.onClosed = onClosed;

    dialog.className = 'ad ad--' + step;
    elBrand.textContent = ad.brand;
    elTitle.textContent = ad.title;
    elBody.textContent = ad.body;
    elCta.textContent = ad.cta;
    elNote.hidden = true;

    startCountdown(ad.closeDelay);
    dialog.showModal();
    state.open = true;
    state.shownAt = performance.now();

    track('popup_view', { popup_id: ad.id, popup_step: step, popup_trigger: trigger });
  }

  function startCountdown(seconds) {
    var left = seconds;
    state.canClose = false;
    elClose.disabled = true;
    elClose.textContent = 'Zamknij za ' + left + ' s';
    clearInterval(state.timer);
    state.timer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearInterval(state.timer);
        state.canClose = true;
        elClose.disabled = false;
        elClose.textContent = 'Zamknij reklamę';
      } else {
        elClose.textContent = 'Zamknij za ' + left + ' s';
      }
    }, 1000);
  }

  function closeAd(method) {
    if (!state.open || !state.canClose) return;
    var c = state.current;
    track('popup_close', {
      popup_id: c.ad.id,
      popup_step: c.step,
      popup_trigger: c.trigger,
      close_method: method,
      popup_visible_ms: Math.round(performance.now() - state.shownAt)
    });
    state.passed += 1;
    state.open = false;
    dialog.close();
    var next = state.onClosed;
    state.onClosed = null;
    setTimeout(function () { if (next) next(); }, 350);
  }

  elClose.addEventListener('click', function () { closeAd('button'); });

  // Esc działa dopiero po upływie odliczania
  dialog.addEventListener('cancel', function (e) {
    e.preventDefault();
    closeAd('escape');
  });

  // Niektóre przeglądarki zamykają okno po dwukrotnym Esc mimo preventDefault.
  // Wtedy i tak liczymy to jako zamknięcie reklamy, żeby lejek był spójny.
  dialog.addEventListener('close', function () {
    if (state.open) {
      state.canClose = true;
      clearInterval(state.timer);
      closeAd('escape_forced');
    }
  });

  elCta.addEventListener('click', function () {
    var c = state.current;
    track('popup_ad_click', { popup_id: c.ad.id, popup_step: c.step });
    elNote.hidden = false;
  });

  /* Bramka: akcja użytkownika wymaga przejścia przez reklamy do progu.
   * Np. gate(3, ...) = przed przejściem dalej użytkownik musi zamknąć
   * reklamy 1–3 (te, których jeszcze nie widział). */
  function gate(threshold, trigger, done) {
    if (state.passed >= threshold) {
      state.busy = false;
      if (done) done();
      return;
    }
    state.busy = true;
    showAd(trigger, function () { gate(threshold, trigger, done); });
  }

  /* ---------- 2. Reklamy 1–3: automatycznie po czasie ----------
   * Reklama 1: 1 s po otwarciu strony.
   * Reklamy 2 i 3: 1 s po zamknięciu poprzedniej.
   * Jeśli na ekranie jest baner Cookiebot, pierwsza reklama czeka na decyzję
   * użytkownika (okno reklamy zablokowałoby baner zgód). */
  var AUTO_ADS = 3;
  var AUTO_DELAY_MS = 1000;
  var CLOSE_PAUSE_MS = 350; // closeAd() już czeka tyle przed wywołaniem kolejnego kroku

  function autoAd(trigger) {
    if (state.busy || state.open || state.passed >= AUTO_ADS) return;
    state.busy = true;
    showAd(trigger, function () {
      state.busy = false;
      setTimeout(function () { autoAd('time_1s_after_close'); }, AUTO_DELAY_MS - CLOSE_PAUSE_MS);
    });
  }

  /* Czy baner Cookiebot czeka na decyzję? Reklama to okno modalne: otwarta
   * w tym momencie zasłoniłaby baner i zablokowała wybór zgód. Bez Cookiebota
   * (np. przy blokerze skryptów) zwraca false i CTA działają jak zwykle. */
  function consentPending() {
    return !!window.Cookiebot && !window.Cookiebot.hasResponse;
  }

  function startAutoAds() {
    var cmp = window.Cookiebot;

    if (!cmp || !cmp.hasResponse) {
      setTimeout(startAutoAds, 300);
      return;
    }

    // 1 s zapasu: najpierw GTM dostaje cookie_consent_update, potem popup_view.
    // Bez tego pierwsze popup_view mogło wyprzedzić zgodę i nie trafić do GA4.
    setTimeout(function () { autoAd('time_1s_load'); }, AUTO_DELAY_MS);
  }
  setTimeout(startAutoAds, AUTO_DELAY_MS);

  /* ---------- 4. cta_click ----------
   * Jeśli ktoś kliknie CTA w przerwie między reklamami 1–3, zaległe pokażą się od razu. */
  var formTitle = document.getElementById('form-title');
  document.querySelectorAll('.js-cta').forEach(function (cta) {
    cta.addEventListener('click', function (e) {
      e.preventDefault();
      track('cta_click', {
        cta_location: cta.getAttribute('data-cta-location'),
        cta_id: cta.id,
        cta_text: cta.textContent.trim()
      });
      if (state.busy) return;
      function goToForm() {
        document.getElementById('formularz').scrollIntoView();
        formTitle.focus({ preventScroll: true });
      }
      // Przed decyzją o zgodach tylko przewijamy; reklamy 1–3 ruszą po decyzji
      if (consentPending()) { goToForm(); return; }
      gate(3, 'cta_click', goToForm);
    });
  });

  /* ---------- 5. Formularz: reklama 4, form_start, walidacja, reklamy 5–6 ---------- */
  var form = document.getElementById(FORM_ID);
  var summary = document.getElementById('error-summary');
  var success = document.getElementById('success');
  var submitBtn = document.getElementById('lead-submit');
  var leadSent = false; // najwyżej jeden sukces na wyświetlenie strony
  var formStarted = false;

  form.addEventListener('focusin', function (e) {
    if (state.passed >= 4 || state.busy || state.open || consentPending()) return;
    var field = e.target;
    gate(4, 'form_focus', function () { field.focus(); });
  });

  form.addEventListener('input', function () {
    if (formStarted) return;
    formStarted = true;
    track('form_start', { form_id: FORM_ID });
  });
  form.addEventListener('change', function () {
    if (formStarted) return;
    formStarted = true;
    track('form_start', { form_id: FORM_ID });
  });

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setError(name, msg) {
    var err = document.getElementById(name + '-err');
    if (err) err.textContent = msg || '';
    var inputs = form.querySelectorAll('[name="' + name + '"]');
    inputs.forEach(function (i) {
      if (msg) i.setAttribute('aria-invalid', 'true');
      else i.removeAttribute('aria-invalid');
    });
  }

  /* WALIDACJA: tylko sprawdza pola i pokazuje błędy. Niczego nie wysyła. */
  function validate() {
    var errors = [];

    var email = (form.elements.email.value || '').trim();
    if (!email) errors.push(['email', 'Wpisz adres e-mail.']);
    else if (!EMAIL_RE.test(email)) errors.push(['email', 'Wpisz adres w formacie nazwa@domena.pl.']);

    if (!form.elements.doswiadczenie.value) errors.push(['doswiadczenie', 'Wybierz swoje doświadczenie.']);
    if (!form.querySelector('input[name="start"]:checked')) errors.push(['start', 'Zaznacz, kiedy możesz zacząć.']);

    ['email', 'doswiadczenie', 'start'].forEach(function (n) { setError(n, ''); });
    errors.forEach(function (e) { setError(e[0], e[1]); });
    return errors;
  }

  /* SUKCES: wywoływany wyłącznie po poprawnej walidacji (i po reklamie 6).
   * To jedyne miejsce, w którym trafia do dataLayer sygnał lead_success.
   * Formularz nie robi żadnego żądania do serwera – to jawna symulacja. */
  function handleDemoSuccess() {
    if (leadSent) return;
    leadSent = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Demonstracja zakończona';
    success.hidden = false;
    success.focus();
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'lead_success',
      form_id: FORM_ID,
      popups_passed: state.passed
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault(); // brak wysyłki na serwer i brak danych w adresie URL
    if (leadSent || state.busy) return; // ponowne kliknięcie po sukcesie nic nie robi

    // Reklama 5: przy próbie wysłania (niezależnie od poprawności danych)
    gate(5, 'submit_attempt', function () {
      var errors = validate();
      if (errors.length) {
        summary.hidden = false;
        summary.focus();
        // Tylko NAZWY pól z błędem, nigdy wartości
        track('form_error', {
          form_id: FORM_ID,
          error_fields: errors.map(function (x) { return x[0]; }).join(','),
          error_count: errors.length
        });
        return; // błąd = brak lead_success
      }
      summary.hidden = true;

      // Reklama 6: po poprawnej walidacji, przed potwierdzeniem
      gate(6, 'submit_valid', handleDemoSuccess);
    });
  });

  /* ---------- 6. Wyjście ze strony: na którym kroku zrezygnował ----------
   * Uwaga: zdarzenia wysyłane przy zamykaniu karty nie zawsze docierają.
   * Traktujcie je jako uzupełnienie lejka, nie jego podstawę. */
  var exitSent = false;
  window.addEventListener('pagehide', function () {
    if (exitSent) return;
    exitSent = true;
    track('lp_exit', {
      popups_passed: state.passed,
      popup_open: state.open,
      open_popup_step: state.open ? state.current.step : 0
    });
  });

  /* ---------- 7. Zmiana zgód (Cookiebot lub inny CMP) ---------- */
  document.getElementById('consent-settings').addEventListener('click', function () {
    if (window.Cookiebot && typeof window.Cookiebot.renew === 'function') {
      window.Cookiebot.renew();
    } else {
      alert('Narzędzie do zarządzania zgodami (CMP) nie jest jeszcze podłączone. Podłączcie Cookiebot lub inny CMP i podepnijcie tu jego funkcję zmiany zgód.');
    }
  });

  var previousConsent = null;

function checkConsentChange() {
  if (!window.Cookiebot || !window.Cookiebot.hasResponse) return;

  var currentConsent = {
    statistics: window.Cookiebot.consent.statistics,
    marketing: window.Cookiebot.consent.marketing
  };

  var revoked = previousConsent && (
    (previousConsent.statistics && !currentConsent.statistics) ||
    (previousConsent.marketing && !currentConsent.marketing)
  );

  previousConsent = currentConsent;

  if (revoked) {
    window.location.reload();
  }
}

window.addEventListener(
  'CookiebotOnConsentReady',
  checkConsentChange
);

checkConsentChange();

})();

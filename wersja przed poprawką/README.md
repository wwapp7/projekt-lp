# LP „Koordynator/ka zmiany” – lejek wytrwałości

Fikcyjna oferta pracy z sześcioma reklamami pop-up ustawionymi na drodze do formularza. Badane pytanie: ile przeszkód użytkownik jest gotów pokonać, zanim zrezygnuje z aplikowania.

## Pliki

- `index.html` – treść strony, miejsca na GTM i CMP (oznaczone komentarzami, zamieńcie `GTM-XXXXXXX`)
- `style.css` – wygląd, widok telefonu i komputera
- `script.js` – sekwencja reklam, zdarzenia `dataLayer`, walidacja formularza
- `assets/` – favicon (własny SVG)

## Trwałe identyfikatory

| Element | Identyfikator |
|---|---|
| Sekcja oferty | `id="oferta"` |
| Formularz | `id="lead-form"`, przycisk `id="lead-submit"` |
| CTA w nagłówku | `id="cta-header"`, `data-cta-location="header"` |
| CTA w hero | `id="cta-hero"`, `data-cta-location="hero"` |
| CTA przy ofercie | `id="cta-oferta"`, `data-cta-location="oferta"` |
| CTA w sekcji pytań | `id="cta-faq"`, `data-cta-location="faq"` |

Formularz ma trzy wymagane pola: e-mail, doświadczenie, termin rozpoczęcia. Po sukcesie wyświetla „Demonstracja zakończona — dane nie zostały wysłane” i blokuje przycisk.

## Sekwencja reklam

Reklamy pojawiają się zawsze w tej samej kolejności, więc `popup_step` jest krokiem lejka. Czas, po którym da się zamknąć reklamę, rośnie z każdym krokiem.

| Krok | popup_id | Co ją wywołuje | Czekanie na „Zamknij” |
|---|---|---|---|
| 1 | ad_kurs_excel | 1 s po otwarciu strony (`time_1s_load`) | 2 s |
| 2 | ad_buty | 1 s po zamknięciu reklamy 1 (`time_1s_after_close`) | 2 s |
| 3 | ad_cv | 1 s po zamknięciu reklamy 2 (`time_1s_after_close`) | 3 s |
| 4 | ad_kawa | pierwsze wejście w pole formularza | 3 s |
| 5 | ad_aplikacja | próba wysłania formularza | 4 s |
| 6 | ad_konkurencja | poprawna walidacja, przed potwierdzeniem | 5 s |

Reklamy 1–3 pojawiają się same, jedna po drugiej. Jeśli na ekranie jest baner Cookiebot, reklama 1 czeka na decyzję o zgodach. Jeśli ktoś w przerwie między nimi kliknie CTA albo wejdzie w formularz, zaległe reklamy pokażą się od razu. Dzięki temu nikt nie dojdzie do `lead_success` bez zamknięcia wszystkich sześciu.

## Zdarzenia w dataLayer

| Zdarzenie | Parametry |
|---|---|
| `cta_click` | `cta_location` (header, hero, oferta, faq), `cta_id`, `cta_text` |
| `section_view` | `section_id`, `visibility_threshold` |
| `form_start` | `form_id` |
| `form_error` | `form_id`, `error_fields` (tylko nazwy pól), `error_count` |
| `lead_success` | `form_id`, `popups_passed` (najwyżej raz na wyświetlenie strony) |
| `popup_view` | `popup_id`, `popup_step`, `popup_trigger` |
| `popup_close` | `popup_id`, `popup_step`, `popup_trigger`, `close_method`, `popup_visible_ms` |
| `popup_ad_click` | `popup_id`, `popup_step` |
| `lp_exit` | `popups_passed`, `popup_open`, `open_popup_step` (wysyłane przy opuszczaniu strony, nie zawsze dociera) |

`page_view` wysyła sam tag Google w GTM. Żadne zdarzenie nie zawiera treści formularza.

Sygnał `lead_success` w dataLayer to wejście dla GTM. W GTM tag GA4 wysyła go do Google jako zdarzenie `generate_lead` (nazwa wymagana w projekcie), a tag Meta jako `Lead`.

## Konfiguracja w GTM (skrót)

1. Zmienne warstwy danych dla każdego parametru z tabeli powyżej.
2. Wyzwalacze typu „Zdarzenie niestandardowe” o nazwach zdarzeń z tabeli.
3. Tagi „Zdarzenie GA4” z tymi samymi nazwami i parametrami (wyjątek: `lead_success` → `generate_lead`); tagi wymagają zgody `analytics_storage`.
4. Meta Pixel: `PageView` przy inicjalizacji, `Lead` na wyzwalaczu `lead_success`; tagi wymagają zgody marketingowej.
5. W GA4 zarejestrujcie parametry niestandardowe (`popup_step`, `popup_id`, `cta_location`, `section_id`, `close_method`) jako wymiary niestandardowe, inaczej nie zobaczycie ich w raportach.

## Lejki w GA4 (Eksploracje → Lejek)

Lejek bazowy z wymagań: `page_view` → `form_start` → `generate_lead`.

Lejek wytrwałości: `page_view` → `popup_close` (popup_step = 1) → … → `popup_close` (popup_step = 6) → `generate_lead`. Odpływ między krokami to liczba osób, które nie zamknęły kolejnej reklamy.

## Ograniczenia interpretacji (do raportu)

- GA4 widzi tylko osoby, które zgodziły się na analitykę; populacja lejka nie jest populacją wszystkich odwiedzających.
- Brak `popup_close` nie mówi, dlaczego ktoś odszedł: przez reklamę, bo stracił zainteresowanie ofertą, czy zamknął kartę z innego powodu.
- Kroki są ułożone w stałej kolejności, więc nie da się oddzielić wpływu konkretnej reklamy od jej pozycji w sekwencji.
- Pasek „Projekt edukacyjny” informuje, że oferta jest fikcyjna, co obniża motywację i zaniża wytrwałość względem prawdziwej oferty.

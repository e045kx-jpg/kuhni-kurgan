/* ==========================================================================
   Студия мебели «Эстетика» · Курган
   Compact Hardened Script:
   - zero innerHTML / eval / document.write
   - direct 1-click lead submit via FormSubmit AJAX (Boxing45kgn@mail.ru)
   - 4-step quiz with gift selection + direct phone capture
   - 60-second once-per-session offer popup
   ========================================================================== */
(() => {
  "use strict";

  const STUDIO = {
    phoneDisplay: "+7 (906) 883-32-65",
    phoneHref: "tel:+79068833265",
    vkMsgUrl: "https://vk.me/mebelkurgan45",
    formEndpoint: "https://formsubmit.co/ajax/Boxing45kgn@mail.ru"
  };

  const ALLOWED_TYPES = new Set([
    "Кухня",
    "Шкаф, гардеробная",
    "Спальня, детская",
    "Прихожая",
    "Другое"
  ]);

  let leadSubmitted = false;

  /* --- Helpers --- */
  function el(tag, attrs, text) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === "class") node.className = v;
        else node.setAttribute(k, String(v));
      }
    }
    if (text !== undefined) node.textContent = String(text);
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function formatRuPhone(raw) {
    let digits = raw.replace(/\D/g, "");
    if (!digits) return "";
    if (digits[0] === "8") digits = "7" + digits.slice(1);
    else if (digits[0] === "9") digits = "7" + digits;
    else if (digits[0] !== "7") digits = "7" + digits;
    digits = digits.slice(0, 11);

    let out = "+7";
    if (digits.length > 1) out += " (" + digits.slice(1, 4);
    if (digits.length > 4) out += ") " + digits.slice(4, 7);
    if (digits.length > 7) out += "-" + digits.slice(7, 9);
    if (digits.length > 9) out += "-" + digits.slice(9, 11);
    return out;
  }

  function bindPhoneMask(input) {
    if (!input) return;
    input.addEventListener("input", (e) => {
      if (e.inputType !== "deleteContentBackward") {
        input.value = formatRuPhone(input.value);
      }
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    });
  }

  async function submitLeadPayload(payload) {
    const res = await fetch(STUDIO.formEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data && data.success === "false") {
      throw new Error("Submit rejected");
    }
    leadSubmitted = true;
    try {
      sessionStorage.setItem("estetika_popup_seen", "1");
    } catch {
      /* ignore storage restrictions */
    }
    return data;
  }

  function renderSendFallback(container) {
    container.className = "form-status form-status--err";
    container.appendChild(
      el(
        "strong",
        null,
        "Не удалось отправить заявку автоматически — свяжитесь с нами напрямую:"
      )
    );
    const actions = el("div", { class: "form-status__actions" });
    actions.append(
      el(
        "a",
        {
          class: "btn btn--primary btn--sm",
          href: STUDIO.vkMsgUrl,
          target: "_blank",
          rel: "noopener noreferrer"
        },
        "Написать во ВКонтакте"
      ),
      el(
        "a",
        { class: "btn btn--ghost btn--sm", href: STUDIO.phoneHref },
        `Позвонить ${STUDIO.phoneDisplay}`
      )
    );
    container.appendChild(actions);
  }

  /* --- 1. Current year --- */
  const year = String(new Date().getFullYear());
  document.querySelectorAll("[data-year]").forEach((n) => {
    n.textContent = year;
  });

  /* --- 2. Mobile navigation & scrollspy --- */
  const navToggle = document.getElementById("navToggle");
  const siteNav = document.getElementById("siteNav");

  function closeNav() {
    if (!navToggle || !siteNav) return;
    navToggle.setAttribute("aria-expanded", "false");
    siteNav.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener("click", () => {
      const open = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!open));
      siteNav.classList.toggle("is-open", !open);
      document.body.style.overflow = open ? "" : "hidden";
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && siteNav.classList.contains("is-open")) {
        closeNav();
        navToggle.focus();
      }
    });

    window.matchMedia("(min-width: 1160px)").addEventListener("change", (e) => {
      if (e.matches) closeNav();
    });

    const navLinks = Array.from(siteNav.querySelectorAll('ul a[href^="#"]'));
    const sections = navLinks
      .map((a) => ({ a, sec: document.querySelector(a.getAttribute("href")) }))
      .filter((item) => item.sec);

    if ("IntersectionObserver" in window && sections.length) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            sections.forEach(({ a, sec }) => {
              if (sec === entry.target) a.setAttribute("aria-current", "location");
              else a.removeAttribute("aria-current");
            });
          });
        },
        { rootMargin: "-25% 0px -65% 0px" }
      );
      sections.forEach(({ sec }) => io.observe(sec));
    }
  }

  /* --- 3. Prefill & scroll to form --- */
  const leadForm = document.getElementById("leadForm");
  const leadType = document.getElementById("leadType");
  const leadComment = document.getElementById("leadComment");
  const leadName = document.getElementById("leadName");
  let lastAutoNote = "";

  function fillLeadForm(typeValue, noteValue) {
    if (leadType && typeValue && ALLOWED_TYPES.has(typeValue)) {
      leadType.value = typeValue;
    }
    if (leadComment && noteValue) {
      const cleanNote = String(noteValue).slice(0, 600);
      const current = leadComment.value.trim();
      if (!current || current === lastAutoNote) {
        leadComment.value = cleanNote;
      } else if (!current.includes(cleanNote)) {
        leadComment.value = `${current}\n${cleanNote}`.slice(0, 600);
      }
      lastAutoNote = cleanNote;
    }
    const formBox = document.getElementById("form");
    if (formBox) {
      formBox.scrollIntoView({ behavior: "smooth", block: "start" });
      if (leadName) {
        window.setTimeout(() => leadName.focus({ preventScroll: true }), 350);
      }
    }
  }

  document.querySelectorAll("[data-prefill-type]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      fillLeadForm(
        btn.getAttribute("data-prefill-type"),
        btn.getAttribute("data-prefill-note")
      );
    });
  });

  /* --- 4. Flagship case gallery thumbnail switcher --- */
  document.querySelectorAll("[data-case-gallery]").forEach((gallery) => {
    const mainBtn = gallery.querySelector(".case__main");
    const mainImg = mainBtn ? mainBtn.querySelector("img") : null;
    const thumbs = Array.from(gallery.querySelectorAll("[data-case-slide]"));
    if (!mainBtn || !mainImg || !thumbs.length) return;

    thumbs.forEach((thumb, idx) => {
      thumb.addEventListener("click", () => {
        const img = thumb.querySelector("img");
        if (!img) return;
        mainImg.src = img.getAttribute("src") || "";
        mainImg.alt = thumb.getAttribute("data-caption") || mainImg.alt;
        mainBtn.setAttribute(
          "data-caption",
          thumb.getAttribute("data-caption") || ""
        );
        mainBtn.setAttribute("data-index", String(idx));
        mainBtn.classList.toggle(
          "is-landscape",
          thumb.getAttribute("data-landscape") === "true"
        );
        thumbs.forEach((t) => t.classList.remove("is-active"));
        thumb.classList.add("is-active");
      });
    });
  });

  /* --- 5. Catalog category filter --- */
  const filterBtns = Array.from(document.querySelectorAll("[data-filter]"));
  const workCards = Array.from(document.querySelectorAll(".work-card[data-cat]"));
  const worksCount = document.getElementById("worksCount");

  if (filterBtns.length && workCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = btn.getAttribute("data-filter") || "all";
        let shown = 0;
        workCards.forEach((card) => {
          const match = cat === "all" || card.getAttribute("data-cat") === cat;
          card.hidden = !match;
          if (match) shown += 1;
        });
        filterBtns.forEach((b) =>
          b.setAttribute("aria-pressed", String(b === btn))
        );
        if (worksCount) {
          worksCount.textContent = `Показано ${shown} из ${workCards.length}`;
        }
      });
    });
  }

  /* --- 6. Lightbox (filter-aware, focus trap) --- */
  let lightboxOverlay = null;
  const triggers = Array.from(document.querySelectorAll("[data-lightbox]"));
  if (triggers.length) {
    const overlay = el("div", {
      class: "lightbox",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Просмотр фотографии",
      hidden: ""
    });
    lightboxOverlay = overlay;
    const dialog = el("div", { class: "lightbox__dialog" });

    const head = el("div", { class: "lightbox__head" });
    const counterEl = el("span", { class: "tabular" });
    const closeBtn = el(
      "button",
      { class: "lightbox__btn", type: "button", "aria-label": "Закрыть просмотр" },
      "✕"
    );
    head.append(counterEl, closeBtn);

    const stage = el("div", { class: "lightbox__stage" });
    const lbImg = el("img", { class: "lightbox__img", alt: "" });
    stage.appendChild(lbImg);

    const bar = el("div", { class: "lightbox__bar" });
    const captionEl = el("p", { class: "lightbox__caption" });
    const controls = el("div", { class: "lightbox__controls" });
    const prevBtn = el(
      "button",
      { class: "lightbox__btn", type: "button", "aria-label": "Предыдущее фото" },
      "←"
    );
    const nextBtn = el(
      "button",
      { class: "lightbox__btn", type: "button", "aria-label": "Следующее фото" },
      "→"
    );
    const ctaBtn = el(
      "button",
      { class: "btn btn--light btn--sm", type: "button" },
      "Хочу похожий"
    );

    controls.append(prevBtn, nextBtn, ctaBtn);
    bar.append(captionEl, controls);
    dialog.append(head, stage, bar);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    const focusables = [closeBtn, prevBtn, nextBtn, ctaBtn];
    let activeItems = [];
    let activeIdx = 0;
    let lastFocus = null;

    function getGroupItems(group) {
      if (group === "catalog") {
        return Array.from(
          document.querySelectorAll('.work-card:not([hidden]) [data-lightbox="catalog"]')
        ).map((btn) => {
          const img = btn.querySelector("img");
          return {
            src: img ? img.getAttribute("src") || "" : "",
            caption: btn.getAttribute("data-caption") || (img ? img.alt : ""),
            compact: true,
            type: btn.getAttribute("data-item-type") || ""
          };
        });
      }
      return Array.from(document.querySelectorAll(`[data-case-slide="${group}"]`)).map(
        (btn) => {
          const img = btn.querySelector("img");
          return {
            src: img ? img.getAttribute("src") || "" : "",
            caption: btn.getAttribute("data-caption") || "",
            compact: false,
            type: btn.getAttribute("data-item-type") || ""
          };
        }
      );
    }

    function renderSlide() {
      const item = activeItems[activeIdx];
      if (!item) return;
      lbImg.src = item.src;
      lbImg.alt = item.caption;
      lbImg.classList.toggle("lightbox__img--compact", item.compact);
      counterEl.textContent = `${activeIdx + 1} / ${activeItems.length}`;
      captionEl.textContent = item.caption;
    }

    function openLightbox(group, index, opener) {
      const items = getGroupItems(group);
      if (!items.length) return;
      activeItems = items;
      activeIdx = Math.max(0, Math.min(index, items.length - 1));
      lastFocus = opener;
      renderSlide();
      overlay.hidden = false;
      document.body.style.overflow = "hidden";
      closeBtn.focus();
    }

    function closeLightbox() {
      overlay.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    }

    triggers.forEach((btn) => {
      btn.addEventListener("click", () => {
        const group = btn.getAttribute("data-lightbox") || "default";
        if (btn.classList.contains("case__main")) {
          openLightbox(group, Number(btn.getAttribute("data-index") || "0"), btn);
        } else {
          const items = getGroupItems(group);
          const img = btn.querySelector("img");
          const src = img ? img.getAttribute("src") : "";
          const idx = items.findIndex((i) => i.src === src);
          openLightbox(group, idx >= 0 ? idx : 0, btn);
        }
      });
    });

    prevBtn.addEventListener("click", () => {
      activeIdx = (activeIdx - 1 + activeItems.length) % activeItems.length;
      renderSlide();
    });

    nextBtn.addEventListener("click", () => {
      activeIdx = (activeIdx + 1) % activeItems.length;
      renderSlide();
    });

    ctaBtn.addEventListener("click", () => {
      const item = activeItems[activeIdx];
      closeLightbox();
      fillLeadForm(
        item && item.type ? item.type : "",
        item ? `Интересует похожий проект: ${item.caption}` : ""
      );
    });

    closeBtn.addEventListener("click", closeLightbox);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (overlay.hidden) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") prevBtn.click();
      else if (e.key === "ArrowRight") nextBtn.click();
      else if (e.key === "Tab") {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* --- 7. Interactive 4-Step Quiz with Gift & Direct Lead Capture --- */
  const quizStepEl = document.querySelector("[data-quiz-step]");
  const quizBarEl = document.querySelector("[data-quiz-bar]");
  const quizBodyEl = document.querySelector("[data-quiz-body]");

  if (quizStepEl && quizBarEl && quizBodyEl) {
    const QUIZ_DATA = [
      {
        label: "Кухня на заказ",
        tiers: [
          {
            title: "Компактная / прямая",
            sub: "Базовые материалы, доводчики",
            formType: "Кухня",
            range: "160 000 – 220 000 ₽",
            note: "Ориентир по нашим готовым кухням (160–218 тыс. ₽)."
          },
          {
            title: "Угловая / встроенная техника",
            sub: "Столешница под дерево или мрамор",
            formType: "Кухня",
            range: "220 000 – 300 000 ₽",
            note: "Похожие проекты в каталоге: 255 000 ₽ и 280 000 ₽."
          },
          {
            title: "Премиум-комплектация",
            sub: "АБС-пластик, HPL «Слотекс», Gola, подсветка",
            formType: "Кухня",
            range: "320 000 – 420 000 ₽",
            note: "Ориентир — кухня «Латте» за 400 000 ₽."
          }
        ]
      },
      {
        label: "Прихожая или шкаф",
        tiers: [
          {
            title: "Шкаф-прихожая с вешалкой",
            sub: "Крючки, скамья, ящики",
            formType: "Прихожая",
            range: "135 000 – 145 000 ₽",
            note: "4 готовые прихожие в каталоге стоят от 137 000 до 145 000 ₽."
          },
          {
            title: "Гардеробная или шкаф до потолка",
            sub: "Индивидуальное наполнение",
            formType: "Шкаф, гардеробная",
            range: "от 90 000 ₽",
            note: "Точную цену рассчитаем по размерам после бесплатного замера."
          }
        ]
      },
      {
        label: "Спальня или детская",
        tiers: [
          {
            title: "Шкаф + тумбы или стеллаж",
            sub: "МДФ / ЛДСП, доводчики Partner",
            formType: "Спальня, детская",
            range: "90 000 – 120 000 ₽",
            note: "Комплект в спальню — 90 000 ₽, детские — 90–120 тыс. ₽."
          },
          {
            title: "Полный комплект комнаты",
            sub: "Шкаф, рабочая зона, хранение",
            formType: "Спальня, детская",
            range: "от 120 000 ₽",
            note: "Подберём материалы под бюджет и сделаем 3D-проект бесплатно."
          }
        ]
      },
      {
        label: "Гостиная, офис или другое",
        tiers: [
          {
            title: "Гостиная, стенка или ТВ-зона",
            sub: "Под размеры и стиль комнаты",
            formType: "Другое",
            range: "Расчёт за 15 минут",
            note: "Подберём материалы и зафиксируем стоимость в договоре."
          },
          {
            title: "Офисная или коммерческая мебель",
            sub: "Столы, шкафы, стойки под заказ",
            formType: "Другое",
            range: "Расчёт за 15 минут",
            note: "Работаем по договору от эконом до премиум."
          }
        ]
      }
    ];

    const TIMELINES = [
      { title: "В ближайший месяц", sub: "Готовы к замеру в ближайшие дни" },
      { title: "Через 1–2 месяца", sub: "Заранее подбираем проект и цену" },
      { title: "Идёт ремонт", sub: "Нужен ориентир по бюджету и советам" }
    ];

    const GIFTS = [
      { title: "Скидка 10% на заказ", sub: "Закрепим за вашим номером телефона" },
      { title: "Мойка в подарок", sub: "При заказе кухонного гарнитура" },
      { title: "Столешница в подарок", sub: "При заказе кухонного гарнитура" }
    ];

    const state = { item: null, tier: null, timeline: "", gift: "" };

    function setBar(cls) {
      quizBarEl.className = cls ? `quiz-bar__fill ${cls}` : "quiz-bar__fill";
    }

    function renderStep1(moveFocus) {
      quizStepEl.textContent = "Шаг 1 из 4";
      setBar("");
      clearNode(quizBodyEl);
      const q = el("p", { class: "quiz-q", tabindex: "-1" }, "1. Какую мебель планируете?");
      const grid = el("div", { class: "quiz-options" });
      QUIZ_DATA.forEach((item) => {
        const btn = el("button", { class: "quiz-opt", type: "button" });
        btn.append(el("strong", null, item.label));
        btn.addEventListener("click", () => {
          state.item = item;
          renderStep2();
        });
        grid.appendChild(btn);
      });
      quizBodyEl.append(q, grid);
      if (moveFocus) q.focus({ preventScroll: true });
    }

    function renderStep2() {
      quizStepEl.textContent = "Шаг 2 из 4";
      setBar("is-s2");
      clearNode(quizBodyEl);
      const q = el(
        "p",
        { class: "quiz-q", tabindex: "-1" },
        `2. ${state.item.label}: какая комплектация ближе?`
      );
      const grid = el("div", { class: "quiz-options" });
      state.item.tiers.forEach((tier) => {
        const btn = el("button", { class: "quiz-opt", type: "button" });
        btn.append(el("strong", null, tier.title), el("span", null, tier.sub));
        btn.addEventListener("click", () => {
          state.tier = tier;
          renderStep3();
        });
        grid.appendChild(btn);
      });
      const back = el("button", { class: "quiz-back", type: "button" }, "← Назад");
      back.addEventListener("click", () => renderStep1(true));
      quizBodyEl.append(q, grid, back);
      q.focus({ preventScroll: true });
    }

    function renderStep3() {
      quizStepEl.textContent = "Шаг 3 из 4";
      setBar("is-s3");
      clearNode(quizBodyEl);
      const q = el("p", { class: "quiz-q", tabindex: "-1" }, "3. Когда планируете установку?");
      const grid = el("div", { class: "quiz-options" });
      TIMELINES.forEach((t) => {
        const btn = el("button", { class: "quiz-opt", type: "button" });
        btn.append(el("strong", null, t.title), el("span", null, t.sub));
        btn.addEventListener("click", () => {
          state.timeline = t.title;
          renderStep4();
        });
        grid.appendChild(btn);
      });
      const back = el("button", { class: "quiz-back", type: "button" }, "← Назад");
      back.addEventListener("click", renderStep2);
      quizBodyEl.append(q, grid, back);
      q.focus({ preventScroll: true });
    }

    function renderStep4() {
      quizStepEl.textContent = "Шаг 4 из 4";
      setBar("is-s4");
      clearNode(quizBodyEl);
      const q = el(
        "p",
        { class: "quiz-q", tabindex: "-1" },
        "4. Выберите ваш подарок к заказу:"
      );
      const grid = el("div", { class: "quiz-options" });
      GIFTS.forEach((g) => {
        const btn = el("button", { class: "quiz-opt", type: "button" });
        btn.append(el("strong", null, g.title), el("span", null, g.sub));
        btn.addEventListener("click", () => {
          state.gift = g.title;
          renderResult();
        });
        grid.appendChild(btn);
      });
      const back = el("button", { class: "quiz-back", type: "button" }, "← Назад");
      back.addEventListener("click", renderStep3);
      quizBodyEl.append(q, grid, back);
      q.focus({ preventScroll: true });
    }

    function renderResult() {
      quizStepEl.textContent = "Расчёт готов";
      setBar("is-full");
      clearNode(quizBodyEl);

      const rangeEl = el(
        "p",
        { class: "quiz-result__range", tabindex: "-1" },
        state.tier.range
      );
      const giftBadge = el(
        "span",
        { class: "quiz-result__gift" },
        `Ваш подарок: ${state.gift}`
      );
      const note = el(
        "p",
        { class: "quiz-result__note" },
        `${state.tier.note} Оставьте телефон — закрепим подарок и сделаем бесплатный 3D-проект.`
      );

      const form = el("form", { class: "quiz-lead-form", novalidate: "" });
      const row = el("div", { class: "quiz-lead-form__row" });
      const qName = el("input", {
        type: "text",
        name: "name",
        autocomplete: "name",
        maxlength: "80",
        required: "",
        placeholder: "Ваше имя",
        "aria-label": "Ваше имя"
      });
      const qPhone = el("input", {
        type: "tel",
        name: "phone",
        autocomplete: "tel",
        inputmode: "tel",
        maxlength: "24",
        required: "",
        placeholder: "+7 (___) ___-__-__",
        "aria-label": "Телефон"
      });
      bindPhoneMask(qPhone);
      row.append(qName, qPhone);

      const consentWrap = el("label", { class: "check" });
      const qConsent = el("input", { type: "checkbox", required: "" });
      const consentText = el("span", null, "Соглашаюсь на обработку персональных данных (");
      consentText.append(
        el("a", { href: "privacy.html" }, "политика"),
        document.createTextNode(")")
      );
      consentWrap.append(qConsent, consentText);

      const submitBtn = el(
        "button",
        { class: "btn btn--accent btn--block", type: "submit" },
        "Закрепить подарок и получить расчёт"
      );
      const status = el("div", {
        class: "form-status",
        role: "status",
        "aria-live": "polite"
      });

      form.append(row, consentWrap, submitBtn, status);

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearNode(status);
        status.className = "form-status";

        const name = qName.value.trim();
        const phone = qPhone.value.trim();
        if (name.length < 2) {
          status.className = "form-status form-status--err";
          status.textContent = "Укажите, пожалуйста, ваше имя.";
          qName.focus();
          return;
        }
        if (phone.replace(/\D/g, "").length < 11) {
          status.className = "form-status form-status--err";
          status.textContent = "Введите корректный номер телефона (11 цифр).";
          qPhone.focus();
          return;
        }
        if (!qConsent.checked) {
          status.className = "form-status form-status--err";
          status.textContent = "Подтвердите согласие на обработку данных.";
          qConsent.focus();
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Отправляем…";
        try {
          await submitLeadPayload({
            _subject: `Квиз «Эстетика»: ${state.item.label} (${state.gift})`,
            _template: "table",
            Источник: "Квиз с подарком",
            Имя: name,
            Телефон: formatRuPhone(phone) || phone,
            Мебель: `${state.item.label} — ${state.tier.title}`,
            Ориентир: state.tier.range,
            Сроки: state.timeline,
            Подарок: state.gift
          });
          status.className = "form-status form-status--ok";
          status.appendChild(
            el(
              "strong",
              null,
              `Готово! Подарок «${state.gift}» закреплён за вашим номером.`
            )
          );
          status.appendChild(
            el("p", null, "Алексей свяжется с вами в ближайшее время.")
          );
          form.reset();
        } catch {
          renderSendFallback(status);
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = "Закрепить подарок и получить расчёт";
        }
      });

      const again = el("button", { class: "quiz-back", type: "button" }, "← Пройти квиз заново");
      again.addEventListener("click", () => renderStep1(true));

      quizBodyEl.append(rangeEl, giftBadge, note, form, again);
      rangeEl.focus({ preventScroll: true });
    }

    renderStep1(false);
  }

  /* --- 8. Main Compact Lead Form (direct FormSubmit AJAX) --- */
  const leadPhone = document.getElementById("leadPhone");
  const leadConsent = document.getElementById("leadConsent");
  const consentLabel = leadConsent ? leadConsent.closest(".check") : null;
  const formStatus = document.getElementById("formStatus");

  bindPhoneMask(leadPhone);

  if (leadName) {
    leadName.addEventListener("input", () => {
      leadName.removeAttribute("aria-invalid");
      leadName.removeAttribute("aria-describedby");
    });
  }

  if (leadConsent) {
    leadConsent.addEventListener("change", () => {
      leadConsent.removeAttribute("aria-invalid");
      leadConsent.removeAttribute("aria-describedby");
      if (consentLabel) consentLabel.classList.remove("check--invalid");
    });
  }

  if (leadForm && formStatus) {
    const submitBtn = leadForm.querySelector('button[type="submit"]');

    leadForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      [leadName, leadPhone, leadConsent].forEach((f) => {
        if (!f) return;
        f.removeAttribute("aria-invalid");
        f.removeAttribute("aria-describedby");
      });
      if (consentLabel) consentLabel.classList.remove("check--invalid");
      clearNode(formStatus);
      formStatus.className = "form-status";

      const trap = leadForm.querySelector('input[name="_honey"]');
      if (trap && trap.value.trim() !== "") return;

      const name = leadName ? leadName.value.trim() : "";
      const phone = leadPhone ? leadPhone.value.trim() : "";
      const type = leadType ? leadType.value : "";
      const comment = leadComment ? leadComment.value.trim() : "";

      if (name.length < 2) {
        formStatus.className = "form-status form-status--err";
        formStatus.textContent = "Укажите, пожалуйста, как к вам обращаться.";
        if (leadName) {
          leadName.setAttribute("aria-invalid", "true");
          leadName.setAttribute("aria-describedby", "formStatus");
          leadName.focus();
        }
        return;
      }

      if (phone.replace(/\D/g, "").length < 11) {
        formStatus.className = "form-status form-status--err";
        formStatus.textContent = "Введите корректный номер телефона (11 цифр).";
        if (leadPhone) {
          leadPhone.setAttribute("aria-invalid", "true");
          leadPhone.setAttribute("aria-describedby", "formStatus");
          leadPhone.focus();
        }
        return;
      }

      if (leadConsent && !leadConsent.checked) {
        formStatus.className = "form-status form-status--err";
        formStatus.textContent = "Подтвердите согласие на обработку персональных данных.";
        leadConsent.setAttribute("aria-invalid", "true");
        leadConsent.setAttribute("aria-describedby", "formStatus");
        if (consentLabel) consentLabel.classList.add("check--invalid");
        leadConsent.focus();
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Отправляем…";
      }

      try {
        await submitLeadPayload({
          _subject: `Новая заявка с сайта «Эстетика»${type ? `: ${type}` : ""}`,
          _template: "table",
          Источник: "Форма записи на замер",
          Имя: name,
          Телефон: formatRuPhone(phone) || phone,
          Мебель: type || "Не указано",
          Комментарий: comment || "—"
        });
        formStatus.className = "form-status form-status--ok";
        formStatus.appendChild(
          el("strong", null, "Заявка отправлена! Спасибо за обращение.")
        );
        formStatus.appendChild(
          el("p", null, "Алексей свяжется с вами в ближайшее время (ежедневно 8:00–23:00).")
        );
        leadForm.reset();
        lastAutoNote = "";
      } catch {
        renderSendFallback(formStatus);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Отправить заявку";
        }
      }
    });
  }

  /* --- 9. 60-Second Timed Offer Popup (once per session) --- */
  const leadModal = document.getElementById("leadModal");
  if (leadModal) {
    const closeModalBtn = leadModal.querySelector("[data-modal-close]");
    const goQuizBtn = leadModal.querySelector("[data-modal-quiz]");
    const goFormBtn = leadModal.querySelector("[data-modal-form]");
    const modalFocusables = [closeModalBtn, goQuizBtn, goFormBtn].filter(Boolean);
    let prevActive = null;

    function openModal() {
      if (leadSubmitted) return;
      if (lightboxOverlay && !lightboxOverlay.hidden) return;
      if (siteNav && siteNav.classList.contains("is-open")) return;
      try {
        if (sessionStorage.getItem("estetika_popup_seen") === "1") return;
        sessionStorage.setItem("estetika_popup_seen", "1");
      } catch {
        /* ignore */
      }
      prevActive = document.activeElement;
      leadModal.hidden = false;
      document.body.style.overflow = "hidden";
      if (closeModalBtn) closeModalBtn.focus();
    }

    function closeModal() {
      leadModal.hidden = true;
      document.body.style.overflow = "";
      if (prevActive && typeof prevActive.focus === "function") prevActive.focus();
    }

    if (closeModalBtn) closeModalBtn.addEventListener("click", closeModal);
    leadModal.addEventListener("click", (e) => {
      if (e.target === leadModal) closeModal();
    });

    if (goQuizBtn) {
      goQuizBtn.addEventListener("click", () => {
        closeModal();
        const quizEl = document.getElementById("quiz");
        if (quizEl) quizEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    if (goFormBtn) {
      goFormBtn.addEventListener("click", () => {
        closeModal();
        fillLeadForm("", "");
      });
    }

    document.addEventListener("keydown", (e) => {
      if (leadModal.hidden) return;
      if (e.key === "Escape") closeModal();
      else if (e.key === "Tab" && modalFocusables.length) {
        const first = modalFocusables[0];
        const last = modalFocusables[modalFocusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    window.setTimeout(openModal, 60000);
  }
})();

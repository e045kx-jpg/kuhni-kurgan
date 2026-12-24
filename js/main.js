/* ==========================================================================
   Студия мебели «Эстетика» · Курган
   Compact Hardened Script (zero innerHTML, strict CSP compatible)
   ========================================================================== */
(() => {
  "use strict";

  const STUDIO = {
    phoneDisplay: "+7 (906) 883-32-65",
    phoneHref: "tel:+79068833265",
    vkMsgUrl: "https://vk.me/mebelkurgan45"
  };

  const ALLOWED_TYPES = new Set([
    "Кухня",
    "Шкаф, гардеробная",
    "Спальня, детская",
    "Прихожая",
    "Другое"
  ]);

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

  /* --- 1. Current year --- */
  const year = String(new Date().getFullYear());
  document.querySelectorAll("[data-year]").forEach((n) => {
    n.textContent = year;
  });

  /* --- 2. Mobile navigation & desktop resize guard --- */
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

    const desktopMq = window.matchMedia("(min-width: 1120px)");
    desktopMq.addEventListener("change", (e) => {
      if (e.matches) closeNav();
    });

    /* Lightweight scrollspy for nav links */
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

  /* --- 3. Prefill & scroll to form (preserves user-typed notes) --- */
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

  /* --- 4. Flagship case gallery thumbnail switcher (no forced lightbox) --- */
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

  /* --- 6. Lightbox (filter-aware, focus trap, top-right close) --- */
  const triggers = Array.from(document.querySelectorAll("[data-lightbox]"));
  if (triggers.length) {
    const overlay = el("div", {
      class: "lightbox",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Просмотр фотографии",
      hidden: ""
    });
    const dialog = el("div", { class: "lightbox__dialog" });

    const head = el("div", { class: "lightbox__head" });
    const counterEl = el("span", { class: "tabular" });
    const closeBtn = el("button", {
      class: "lightbox__btn",
      type: "button",
      "aria-label": "Закрыть просмотр"
    }, "✕");
    head.append(counterEl, closeBtn);

    const stage = el("div", { class: "lightbox__stage" });
    const lbImg = el("img", { class: "lightbox__img", alt: "" });
    stage.appendChild(lbImg);

    const bar = el("div", { class: "lightbox__bar" });
    const captionEl = el("p", { class: "lightbox__caption" });
    const controls = el("div", { class: "lightbox__controls" });
    const prevBtn = el("button", {
      class: "lightbox__btn",
      type: "button",
      "aria-label": "Предыдущее фото"
    }, "←");
    const nextBtn = el("button", {
      class: "lightbox__btn",
      type: "button",
      "aria-label": "Следующее фото"
    }, "→");
    const ctaBtn = el("button", {
      class: "btn btn--light btn--sm",
      type: "button"
    }, "Хочу похожий");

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
      return Array.from(
        document.querySelectorAll(`[data-case-slide="${group}"]`)
      ).map((btn) => {
        const img = btn.querySelector("img");
        return {
          src: img ? img.getAttribute("src") || "" : "",
          caption: btn.getAttribute("data-caption") || "",
          compact: false,
          type: btn.getAttribute("data-item-type") || ""
        };
      });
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
      if (lastFocus && typeof lastFocus.focus === "function") {
        lastFocus.focus();
      }
    }

    triggers.forEach((btn) => {
      btn.addEventListener("click", () => {
        const group = btn.getAttribute("data-lightbox") || "default";
        if (btn.classList.contains("case__main")) {
          const idx = Number(btn.getAttribute("data-index") || "0");
          openLightbox(group, idx, btn);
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
      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        prevBtn.click();
      } else if (e.key === "ArrowRight") {
        nextBtn.click();
      } else if (e.key === "Tab") {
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

  /* --- 7. Interactive 2-step Quiz --- */
  const quizStepEl = document.querySelector("[data-quiz-step]");
  const quizBarEl = document.querySelector("[data-quiz-bar]");
  const quizBodyEl = document.querySelector("[data-quiz-body]");

  if (quizStepEl && quizBarEl && quizBodyEl) {
    const QUIZ_DATA = {
      kitchen: {
        label: "Кухня на заказ",
        tiers: [
          {
            title: "Компактная / прямая",
            sub: "Базовые материалы, доводчики",
            formType: "Кухня",
            range: "160 000 – 220 000 ₽",
            note: "Ориентир по нашим готовым кухням из каталога (160–218 тыс. ₽)."
          },
          {
            title: "Угловая / встроенная техника",
            sub: "Столешница под дерево или мрамор",
            formType: "Кухня",
            range: "220 000 – 300 000 ₽",
            note: "Похожие проекты в каталоге: кухни за 255 000 ₽ и 280 000 ₽."
          },
          {
            title: "Премиум-комплектация",
            sub: "АБС-пластик, HPL «Слотекс», Gola, подсветка",
            formType: "Кухня",
            range: "320 000 – 420 000 ₽",
            note: "Ориентир — наша кухня «Латте» за 400 000 ₽."
          }
        ]
      },
      hallway: {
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
            note: "Точную цену рассчитаем по размерам ниши после бесплатного замера."
          }
        ]
      },
      bedroom: {
        label: "Спальня или детская",
        tiers: [
          {
            title: "Шкаф + тумбы или стеллаж",
            sub: "МДФ / ЛДСП, доводчики Partner",
            formType: "Спальня, детская",
            range: "90 000 – 120 000 ₽",
            note: "Комплект в спальню — 90 000 ₽, шкафы в детскую — 90–120 тыс. ₽."
          },
          {
            title: "Полный комплект комнаты",
            sub: "Шкаф, рабочая зона, хранение",
            formType: "Спальня, детская",
            range: "от 120 000 ₽",
            note: "Подберём материалы под ваш бюджет и сделаем 3D-проект бесплатно."
          }
        ]
      },
      other: {
        label: "Гостиная, офис или другое",
        tiers: [
          {
            title: "Гостиная, стенка или ТВ-зона",
            sub: "Под размеры и стиль комнаты",
            formType: "Другое",
            range: "Расчёт за 15 минут",
            note: "Подберём материалы под ваш бюджет и зафиксируем стоимость в договоре."
          },
          {
            title: "Офисная или коммерческая мебель",
            sub: "Столы, шкафы, стойки под заказ",
            formType: "Другое",
            range: "Расчёт за 15 минут",
            note: "Работаем по договору от эконом до премиум — бесплатно сделаем замер."
          }
        ]
      }
    };

    function renderStep1(moveFocus) {
      quizStepEl.textContent = "Шаг 1 из 2";
      quizBarEl.classList.remove("is-step2", "is-full");
      clearNode(quizBodyEl);
      const q = el("p", { class: "quiz-q", tabindex: "-1" }, "Какую мебель планируете?");
      quizBodyEl.appendChild(q);
      const grid = el("div", { class: "quiz-options" });
      for (const item of Object.values(QUIZ_DATA)) {
        const btn = el("button", { class: "quiz-opt", type: "button" });
        btn.append(el("strong", null, item.label));
        btn.addEventListener("click", () => renderStep2(item));
        grid.appendChild(btn);
      }
      quizBodyEl.appendChild(grid);
      if (moveFocus) q.focus({ preventScroll: true });
    }

    function renderStep2(item) {
      quizStepEl.textContent = "Шаг 2 из 2";
      quizBarEl.classList.remove("is-full");
      quizBarEl.classList.add("is-step2");
      clearNode(quizBodyEl);
      const q = el(
        "p",
        { class: "quiz-q", tabindex: "-1" },
        `${item.label}: какая комплектация ближе?`
      );
      quizBodyEl.appendChild(q);
      const grid = el("div", { class: "quiz-options" });
      item.tiers.forEach((tier) => {
        const btn = el("button", { class: "quiz-opt", type: "button" });
        btn.append(el("strong", null, tier.title), el("span", null, tier.sub));
        btn.addEventListener("click", () => renderResult(item, tier));
        grid.appendChild(btn);
      });
      const back = el(
        "button",
        { class: "quiz-back", type: "button" },
        "← Назад к выбору мебели"
      );
      back.addEventListener("click", () => renderStep1(true));
      quizBodyEl.append(grid, back);
      q.focus({ preventScroll: true });
    }

    function renderResult(item, tier) {
      quizStepEl.textContent = "Готово";
      quizBarEl.classList.remove("is-step2");
      quizBarEl.classList.add("is-full");
      clearNode(quizBodyEl);
      const rangeEl = el("p", { class: "quiz-result__range", tabindex: "-1" }, tier.range);
      quizBodyEl.append(
        rangeEl,
        el("p", { class: "quiz-result__note" }, tier.note)
      );
      const actions = el("div", { class: "quiz-result__actions" });
      const goForm = el(
        "button",
        { class: "btn btn--light", type: "button" },
        "Записаться на замер"
      );
      goForm.addEventListener("click", () => {
        fillLeadForm(
          tier.formType,
          `Квиз: ${item.label} (${tier.title}), ориентир ${tier.range}`
        );
      });
      const again = el(
        "button",
        { class: "btn btn--outline-light", type: "button" },
        "Пройти заново"
      );
      again.addEventListener("click", () => renderStep1(true));
      actions.append(goForm, again);
      quizBodyEl.appendChild(actions);
      rangeEl.focus({ preventScroll: true });
    }

    renderStep1(false);
  }

  /* --- 8. Phone input mask (Backspace-safe) & clear static form --- */
  const leadPhone = document.getElementById("leadPhone");
  const leadConsent = document.getElementById("leadConsent");
  const consentLabel = leadConsent ? leadConsent.closest(".check") : null;
  const formStatus = document.getElementById("formStatus");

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

  function clearFieldErrors() {
    [leadName, leadPhone, leadConsent].forEach((field) => {
      if (!field) return;
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    });
    if (consentLabel) consentLabel.classList.remove("check--invalid");
  }

  if (leadPhone) {
    leadPhone.addEventListener("input", (e) => {
      if (e.inputType !== "deleteContentBackward") {
        leadPhone.value = formatRuPhone(leadPhone.value);
      }
      leadPhone.removeAttribute("aria-invalid");
      leadPhone.removeAttribute("aria-describedby");
    });
  }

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

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  if (leadForm && formStatus) {
    leadForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearFieldErrors();
      clearNode(formStatus);
      formStatus.className = "form-status";

      const trap = leadForm.querySelector('input[name="bot-field"]');
      if (trap && trap.value.trim() !== "") return;

      const name = leadName ? leadName.value.trim() : "";
      const phone = leadPhone ? leadPhone.value.trim() : "";
      const digits = phone.replace(/\D/g, "");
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

      if (digits.length < 11) {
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

      const summary = [
        "Заявка на бесплатный замер (сайт «Эстетика»):",
        `Имя: ${name}`,
        `Телефон: ${formatRuPhone(phone) || phone}`,
        type ? `Мебель: ${type}` : null,
        comment ? `Комментарий: ${comment}` : null
      ]
        .filter(Boolean)
        .join("\n");

      const copied = await copyText(summary);

      formStatus.className = "form-status form-status--ok";
      formStatus.appendChild(
        el(
          "strong",
          null,
          copied
            ? "Текст заявки скопирован — откройте диалог ВКонтакте и нажмите «Вставить»."
            : "Заявка готова — скопируйте текст ниже и отправьте нам во ВКонтакте или позвоните."
        )
      );
      formStatus.appendChild(
        el(
          "p",
          null,
          "Заявка с сайта автоматически не отправляется: вы сами передаёте текст удобным способом."
        )
      );

      const preview = el("textarea", {
        class: "form-status__text",
        readonly: "",
        "aria-label": "Текст заявки"
      });
      preview.value = summary;
      formStatus.appendChild(preview);

      const actions = el("div", { class: "form-status__actions" });
      const vkLink = el(
        "a",
        {
          class: "btn btn--primary btn--sm",
          href: STUDIO.vkMsgUrl,
          target: "_blank",
          rel: "noopener noreferrer"
        },
        "Открыть диалог ВКонтакте"
      );
      const copyBtn = el(
        "button",
        { class: "btn btn--ghost btn--sm", type: "button" },
        "Скопировать текст"
      );
      copyBtn.addEventListener("click", async () => {
        const ok = await copyText(summary);
        if (!ok) {
          preview.select();
        }
        copyBtn.textContent = ok ? "Скопировано ✓" : "Выделено — нажмите Ctrl+C";
      });
      const callLink = el(
        "a",
        {
          class: "btn btn--ghost btn--sm",
          href: STUDIO.phoneHref
        },
        `Позвонить ${STUDIO.phoneDisplay}`
      );
      actions.append(vkLink, copyBtn, callLink);
      formStatus.appendChild(actions);
    });
  }
})();

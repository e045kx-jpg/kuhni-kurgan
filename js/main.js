/* =========================================================
   Студия мебели «Эстетика» (Курган) — общий скрипт
   Меню на телефоне, анимации при прокрутке, счётчики,
   фильтр работ, лайтбокс для фото и отправка заявки.
   ========================================================= */

(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js"); // без JS блоки с data-reveal видны сразу

  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* ---------------------------------------------------------
     НАСТРОЙКИ ЗАЯВКИ
     Сайт статичный (без сервера), поэтому форма не отправляет
     письма сама: она собирает текст заявки и копирует его,
     а отправить можно в WhatsApp / Telegram / ВК.
     Заполните нужные поля (строки в кавычках):
       whatsapp: "79001234567"  — цифры без +, пробелов и скобок
       telegram: "my_username"  — ник в Telegram без @
       vk:       "https://vk.ru/..." — ссылка на группу или диалог
     --------------------------------------------------------- */
  var FORM_SETTINGS = {
    whatsapp: "",
    telegram: "",
    vk: "https://vk.ru/mebelkurgan45"
  };

  /* ===== Прокрутка: шапка, полоса прогресса, кнопка «наверх» ===== */
  var header = document.querySelector(".site-header");

  var progress = document.createElement("div");
  progress.className = "scroll-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  var toTop = document.createElement("button");
  toTop.type = "button";
  toTop.className = "to-top";
  toTop.setAttribute("aria-label", "Наверх");
  toTop.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(toTop);
  toTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  var scrollTick = false;
  function updateScroll() {
    scrollTick = false;
    var y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle("is-scrolled", y > 8);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    progress.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    toTop.classList.toggle("is-visible", y > 520);
  }
  function onScroll() {
    if (scrollTick) return;
    scrollTick = true;
    window.requestAnimationFrame(updateScroll);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  updateScroll();

  /* ===== Меню на телефоне ===== */
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("siteNav");
  if (toggle && nav) {
    var closeNav = function () {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("is-open");
    };
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        closeNav();
        toggle.focus();
      }
    });
    document.addEventListener("click", function (event) {
      if (!nav.classList.contains("is-open")) return;
      if (nav.contains(event.target) || toggle.contains(event.target)) return;
      closeNav();
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 960) closeNav();
    });
  }

  /* ===== Год в подвале ===== */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ===== Появление блоков при прокрутке ===== */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
  if (revealEls.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) { el.classList.add("is-in"); });
    } else {
      var revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
      revealEls.forEach(function (el) { revealObserver.observe(el); });
    }
  }

  /* ===== Анимированные счётчики (цифры под первым экраном) ===== */
  function formatNumber(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  }

  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (isNaN(target)) return;
    if (reduceMotion) {
      el.textContent = formatNumber(target);
      return;
    }
    var duration = 1400;
    var start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatNumber(Math.round(target * eased));
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));
  if (counters.length && !reduceMotion) {
    if (!("IntersectionObserver" in window)) {
      counters.forEach(animateCount);
    } else {
      var countObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCount(entry.target);
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.5 });
      counters.forEach(function (el) { countObserver.observe(el); });
    }
  }

  /* ===== Фильтр на странице «Наши работы» ===== */
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filter"));
  var works = Array.prototype.slice.call(document.querySelectorAll(".work"));
  var worksCount = document.getElementById("worksCount");

  if (filterButtons.length && works.length) {
    var playCards = function (cards) {
      cards.forEach(function (card, i) {
        card.classList.remove("is-shown");
        card.style.animationDelay = reduceMotion ? "" : (Math.min(i, 9) * 45) + "ms";
      });
      void document.body.offsetWidth; // перезапуск анимации
      cards.forEach(function (card) { card.classList.add("is-shown"); });
    };

    var applyFilter = function (filter) {
      var shown = [];
      works.forEach(function (card) {
        var match = filter === "all" || card.getAttribute("data-cat") === filter;
        card.classList.toggle("is-hidden", !match);
        if (match) shown.push(card);
      });
      if (worksCount) {
        worksCount.textContent = "Показано " + shown.length + " из " + works.length;
      }
      playCards(shown);
    };

    filterButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        filterButtons.forEach(function (other) {
          other.setAttribute("aria-pressed", String(other === button));
        });
        applyFilter(button.getAttribute("data-filter"));
      });
    });

    /* первое появление карточек — когда каталог попадает в поле зрения */
    var catalog = document.querySelector(".projects--catalog") || works[0].parentNode;
    var initialPlayed = false;
    var playInitial = function () {
      if (initialPlayed) return;
      initialPlayed = true;
      var active = filterButtons.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0];
      applyFilter(active ? active.getAttribute("data-filter") : "all");
    };
    if (reduceMotion || !("IntersectionObserver" in window)) {
      playInitial();
    } else {
      var catalogObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          playInitial();
        });
      }, { threshold: 0.08 });
      catalogObserver.observe(catalog);
    }
  }

  /* ===== Галереи проектов: превью фото в большой рамке ===== */
  Array.prototype.slice.call(document.querySelectorAll(".showcase")).forEach(function (showcase) {
    var main = showcase.querySelector(".showcase__main");
    var thumbs = Array.prototype.slice.call(showcase.querySelectorAll(".showcase__thumbs button"));
    if (!main || !thumbs.length) return;
    var mainImg = main.querySelector("img");
    if (!mainImg) return;

    var preview = function (thumb) {
      var img = thumb.querySelector("img");
      if (!img) return;
      mainImg.src = img.getAttribute("src");
      var alt = thumb.getAttribute("data-caption") || img.getAttribute("alt") || "";
      mainImg.alt = alt;
      main.setAttribute("data-caption", alt);
      main._openThumb = thumb; // какую миниатюру показать в лайтбоксе
      main.setAttribute("aria-label", "Открыть фото " + (thumbs.indexOf(thumb) + 1) + " из " + thumbs.length);
      thumbs.forEach(function (t) { t.classList.toggle("is-active", t === thumb); });
    };

    thumbs.forEach(function (thumb) {
      thumb.addEventListener("mouseenter", function () { preview(thumb); });
      thumb.addEventListener("focus", function () { preview(thumb); });
    });

    /* по умолчанию в большой рамке — первое фото */
    preview(thumbs[0]);
  });

  /* ===== Лайтбокс: просмотр фото во весь экран ===== */
  (function initLightbox() {
    if (!document.querySelector("[data-lightbox]")) return;

    var box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Просмотр фотографий");
    box.setAttribute("aria-hidden", "true");
    box.innerHTML =
      '<span class="lightbox__counter" aria-live="polite"></span>' +
      '<button class="lightbox__nav lightbox__nav--prev" type="button" aria-label="Предыдущее фото">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' +
      '</button>' +
      '<figure class="lightbox__figure">' +
        '<img class="lightbox__img" alt="">' +
        '<figcaption class="lightbox__caption"></figcaption>' +
      '</figure>' +
      '<button class="lightbox__nav lightbox__nav--next" type="button" aria-label="Следующее фото">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' +
      '</button>' +
      '<button class="lightbox__close" type="button" aria-label="Закрыть просмотр">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
      '</button>';
    document.body.appendChild(box);

    var imgEl = box.querySelector(".lightbox__img");
    var captionEl = box.querySelector(".lightbox__caption");
    var counterEl = box.querySelector(".lightbox__counter");
    var btnClose = box.querySelector(".lightbox__close");
    var btnPrev = box.querySelector(".lightbox__nav--prev");
    var btnNext = box.querySelector(".lightbox__nav--next");

    var currentList = [];
    var currentIndex = 0;
    var lastFocus = null;

    function show(index) {
      if (!currentList.length) return;
      currentIndex = (index + currentList.length) % currentList.length;
      var trigger = currentList[currentIndex];
      var img = trigger.querySelector("img");
      var src = trigger.getAttribute("data-full") || (img ? img.getAttribute("src") : "");
      var caption = trigger.getAttribute("data-caption") || (img ? img.getAttribute("alt") : "") || "";
      imgEl.setAttribute("src", src);
      imgEl.setAttribute("alt", caption);
      captionEl.textContent = caption;
      captionEl.hidden = !caption;
      var multi = currentList.length > 1;
      counterEl.textContent = multi ? (currentIndex + 1) + " / " + currentList.length : "";
      btnPrev.hidden = !multi;
      btnNext.hidden = !multi;
    }

    function open(trigger) {
      var group = trigger.getAttribute("data-lightbox");
      var all = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox="' + group + '"]'));
      /* большая рамка галереи — кнопка-«пускатель», в список фото она не входит */
      currentList = all.filter(function (el) {
        return el.offsetParent !== null && !el.hidden && !el.classList.contains("showcase__main");
      });

      var target = trigger;
      if (trigger._openThumb && currentList.indexOf(trigger._openThumb) !== -1) {
        target = trigger._openThumb;
      }
      var index = currentList.indexOf(target);
      if (index === -1) {
        currentList = [trigger];
        index = 0;
      }

      lastFocus = document.activeElement;
      document.body.classList.add("lb-lock");
      box.classList.add("is-open");
      box.setAttribute("aria-hidden", "false");
      show(index);
      /* фокус — после того как окно станет видимым (иначе браузер его не примет) */
      window.requestAnimationFrame(function () {
        if (box.classList.contains("is-open")) btnClose.focus();
      });
    }

    function close() {
      if (!box.classList.contains("is-open")) return;
      box.classList.remove("is-open");
      box.setAttribute("aria-hidden", "true");
      document.body.classList.remove("lb-lock");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    document.addEventListener("click", function (event) {
      var trigger = event.target.closest ? event.target.closest("[data-lightbox]") : null;
      if (trigger) {
        event.preventDefault();
        open(trigger);
        return;
      }
      if (event.target === box) close();
    });

    btnClose.addEventListener("click", close);
    btnPrev.addEventListener("click", function () { show(currentIndex - 1); });
    btnNext.addEventListener("click", function () { show(currentIndex + 1); });

    document.addEventListener("keydown", function (event) {
      if (!box.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        close();
        return;
      }
      if (event.key === "ArrowLeft" && currentList.length > 1) {
        event.preventDefault();
        show(currentIndex - 1);
        return;
      }
      if (event.key === "ArrowRight" && currentList.length > 1) {
        event.preventDefault();
        show(currentIndex + 1);
        return;
      }
      if (event.key === "Tab") {
        var focusables = [btnClose, btnPrev, btnNext].filter(function (b) { return !b.hidden; });
        var i = focusables.indexOf(document.activeElement);
        var next = event.shiftKey ? (i <= 0 ? focusables.length - 1 : i - 1) : (i === -1 || i === focusables.length - 1 ? 0 : i + 1);
        event.preventDefault();
        focusables[next].focus();
      }
    });

    /* свайп на телефоне */
    var touchX = null;
    var touchY = null;
    box.addEventListener("touchstart", function (event) {
      if (event.touches.length !== 1) return;
      touchX = event.touches[0].clientX;
      touchY = event.touches[0].clientY;
    }, { passive: true });
    box.addEventListener("touchend", function (event) {
      if (touchX === null || currentList.length < 2) return;
      var dx = event.changedTouches[0].clientX - touchX;
      var dy = event.changedTouches[0].clientY - touchY;
      touchX = null;
      touchY = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        show(currentIndex + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });
  })();

  /* ===== Квиз: примерный расчёт стоимости (главная) ===== */
  (function initQuiz() {
    var quizBody = document.querySelector("[data-quiz-body]");
    if (!quizBody) return;

    var stepLabel = document.querySelector("[data-quiz-step]");
    var progressBar = document.querySelector("[data-quiz-bar]");

    /* Реальные проекты из каталога ВКонтакте: цены — как в ВК */
    var PROJECTS = {
      latte: { name: "Кухня «Латте»", price: 400000, img: "img/works/latte-01.jpg", href: "works.html#latte" },
      kk01: { name: "Кухня для Сергея и Елены", price: 280000, img: "img/works/vk-kitchen-01.jpg", href: "works.html#catalog" },
      kk02: { name: "Кухня для Владислава и Ольги", price: 255000, img: "img/works/vk-kitchen-02.jpg", href: "works.html#catalog" },
      kk03: { name: "Кухня с обеденной зоной", price: 185000, img: "img/works/vk-kitchen-03.jpg", href: "works.html#catalog" },
      kk04: { name: "Серая угловая кухня", price: 160000, img: "img/works/vk-kitchen-04.jpg", href: "works.html#catalog" },
      kk05: { name: "Кухня со светлыми верхними шкафами", price: 218000, img: "img/works/vk-kitchen-05.jpg", href: "works.html#catalog" },
      kk06: { name: "Кухня в молочных тонах", price: 200000, img: "img/works/vk-kitchen-06.jpg", href: "works.html#catalog" },
      hall01: { name: "Прихожая со шкафами", price: 144000, img: "img/works/vk-hall-01.jpg", href: "works.html#catalog" },
      hall02: { name: "Шкаф-прихожая с зеркалом", price: 139000, img: "img/works/vk-hall-02.jpg", href: "works.html#catalog" },
      hall03: { name: "Шкаф-прихожая с вешалкой", price: 137000, img: "img/works/vk-hall-03.jpg", href: "works.html#catalog" },
      hall04: { name: "Светлый шкаф-прихожая", price: 145000, img: "img/works/vk-hall-04.jpg", href: "works.html#catalog" },
      bedroom: { name: "Комплект в спальню: шкаф и тумбы", price: 90000, img: "img/works/bedroom-01.jpg", href: "works.html#bedroom" },
      kids01: { name: "Шкаф в детскую со столом", price: 90000, img: "img/works/vk-kids-01.jpg", href: "works.html#catalog" },
      kids02: { name: "Детский шкаф с рабочей зоной", price: 120000, img: "img/works/vk-kids-02.jpg", href: "works.html#catalog" }
    };

    /* Вопросы и варианты. items — ключи проектов, по которым считается
       диапазон «от–до»; show — какие из них показать в списке. */
    var CATEGORIES = [
      {
        icon: "К",
        label: "Кухня",
        hint: "Гарнитуры по вашим размерам",
        question: "Какая кухня вам ближе?",
        options: [
          { label: "Практичная и недорогая", hint: "Для тех, кто хочет уложиться в бюджет", items: ["kk04", "kk03", "kk06"] },
          { label: "Современная, с дизайном", hint: "Цветные фасады, столешница под дерево и мрамор", items: ["kk05", "kk02", "kk01"] },
          { label: "Премиум-класс", hint: "Кухня «Латте»: АБС-пластик, HPL, профиль Gola, подсветка", items: ["latte"] },
          { label: "Покажите все варианты", hint: "Весь диапазон цен на кухни из каталога", items: ["kk04", "kk03", "kk06", "kk05", "kk02", "kk01", "latte"], show: ["kk04", "kk02", "kk01", "latte"], moreHref: "prices.html#catalog" }
        ]
      },
      {
        icon: "Ш",
        label: "Шкаф или гардеробная",
        hint: "Шкафы в спальню, детскую и прихожую",
        question: "Какой шкаф вам нужен?",
        options: [
          { label: "Шкаф в спальню или детскую", hint: "Распашной шкаф, комплект с тумбами или детский", items: ["bedroom", "kids01", "kids02"] },
          { label: "Шкаф-прихожая", hint: "Для коридора: шкаф, рейки, скамья", items: ["hall03", "hall02", "hall01", "hall04"] },
          { label: "Гардеробная", hint: "Считаем индивидуально по размерам", custom: true },
          { label: "Покажите все варианты", hint: "Шкафы, прихожие и детские из каталога", items: ["bedroom", "kids01", "kids02", "hall03", "hall02", "hall01", "hall04"], show: ["bedroom", "kids01", "hall03", "hall04"], moreHref: "prices.html#catalog" }
        ]
      },
      {
        icon: "П",
        label: "Прихожая",
        hint: "Вешалки, скамьи, шкафы для коридора",
        question: "Какая прихожая вам нужна?",
        options: [
          { label: "С открытой вешалкой и скамьёй", hint: "Крючки, рейки и место, где можно присесть", items: ["hall03", "hall02"] },
          { label: "С закрытыми шкафами", hint: "Фасады скрывают одежду и обувь", items: ["hall01", "hall04"] },
          { label: "Покажите все варианты", hint: "Все 4 прихожие из каталога", items: ["hall03", "hall02", "hall01", "hall04"] }
        ]
      },
      {
        icon: "С",
        label: "Спальня или детская",
        hint: "Комплекты, шкафы и тумбы",
        question: "Что хотите поставить?",
        options: [
          { label: "Комплект в спальню", hint: "Распашной шкаф и две прикроватные тумбы", items: ["bedroom"] },
          { label: "Шкаф в детскую", hint: "Со столом и рабочей зоной у окна", items: ["kids01", "kids02"] },
          { label: "Покажите все варианты", hint: "Спальня и детские из каталога", items: ["bedroom", "kids01", "kids02"] }
        ]
      }
    ];

    var step = 0; // 0 — что заказываем, 1 — уточнение, 2 — результат
    var answers = { category: null, option: null };

    function num(n) {
      return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
    }

    function plural(n, one, few, many) {
      var n10 = n % 10;
      var n100 = n % 100;
      if (n10 === 1 && n100 !== 11) return one;
      if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
      return many;
    }

    function renderResult(cat, opt) {
      var html = '<div class="quiz__result" tabindex="-1" data-quiz-focus>';

      if (opt.custom) {
        html +=
          '<span class="quiz__result-kicker">Гардеробная · Индивидуальный расчёт</span>' +
          '<p class="quiz__price quiz__price--custom">Рассчитаем индивидуально</p>' +
          '<p class="quiz__result-note">Готового проекта гардеробной с ценой в каталоге пока нет — не хотим называть цифру наугад. Пришлите размеры в ВК или запишитесь на бесплатный замер: подготовим 3D-проект и точный расчёт.</p>';
      } else {
        var items = opt.items.map(function (key) { return PROJECTS[key]; });
        var prices = items.map(function (p) { return p.price; }).sort(function (a, b) { return a - b; });
        var min = prices[0];
        var max = prices[prices.length - 1];
        var priceText = min === max
          ? num(min) + "\u00A0₽"
          : num(min) + " – " + num(max) + "\u00A0₽";

        html +=
          '<span class="quiz__result-kicker">Примерная стоимость · ' + cat.label + '</span>' +
          '<p class="quiz__price">' + priceText + '</p>';

        var note = items.length === 1
          ? "Это цена готового проекта из нашего каталога. Стоимость вашей мебели зависит от размеров, материалов и наполнения — её зафиксируем в договоре после бесплатного замера."
          : "Ориентир по " + items.length + " готовым проектам из нашего каталога. Точная стоимость зависит от размеров, материалов и наполнения — её зафиксируем в договоре после бесплатного замера.";
        html += '<p class="quiz__result-note">' + note + '</p>';

        var shown = (opt.show || opt.items).map(function (key) { return PROJECTS[key]; });
        html += '<div class="quiz__matches"><p class="quiz__matches-title">Похожие работы</p><ul>';
        shown.forEach(function (p) {
          html +=
            '<li><a class="quiz-match" href="' + p.href + '">' +
              '<img src="' + p.img + '" width="46" height="46" loading="lazy" alt="">' +
              '<b>' + p.name + '</b>' +
              '<small>' + num(p.price) + '\u00A0₽</small>' +
            '</a></li>';
        });
        html += '</ul>';

        var hiddenCount = items.length - shown.length;
        if (hiddenCount > 0 && opt.moreHref) {
          html += '<a class="quiz__more" href="' + opt.moreHref + '">Ещё ' + hiddenCount + ' ' +
            plural(hiddenCount, "проект", "проекта", "проектов") + ' — в разделе «Цены» →</a>';
        }
        html += '</div>';
      }

      html +=
        '<div class="quiz__actions">' +
          '<a class="btn btn--primary" href="contacts.html#form">Записаться на замер</a>' +
          '<a class="btn btn--ghost" href="https://vk.ru/mebelkurgan45" target="_blank" rel="noopener">Написать в ВК</a>' +
        '</div>' +
        '<div class="quiz__foot">' +
          '<button class="quiz__back" type="button" data-quiz-back>← Изменить ответ</button>' +
          '<button class="quiz__restart" type="button" data-quiz-restart>Пройти ещё раз</button>' +
        '</div>' +
      '</div>';

      return html;
    }

    function render() {
      var html = "";
      var label = "";
      var barWidth = "50%";

      if (step === 0) {
        label = "Шаг 1 из 2";
        barWidth = "50%";
        html += '<p class="quiz__question" tabindex="-1" data-quiz-focus>Что хотите заказать?</p>' +
          '<div class="quiz__options" role="group" aria-label="Что хотите заказать?">';
        CATEGORIES.forEach(function (cat, i) {
          html +=
            '<button class="quiz__option" type="button" data-quiz-option="' + i + '">' +
              '<span class="quiz__option-icon" aria-hidden="true">' + cat.icon + '</span>' +
              '<span class="quiz__option-text"><b>' + cat.label + '</b><small>' + cat.hint + '</small></span>' +
              '<span class="quiz__option-arrow" aria-hidden="true">→</span>' +
            '</button>';
        });
        html += '</div>' +
          '<div class="quiz__foot"><span class="quiz__hint">Два вопроса — и вы увидите ориентир по стоимости</span></div>';
      } else if (step === 1) {
        var cat = CATEGORIES[answers.category];
        label = "Шаг 2 из 2";
        barWidth = "100%";
        html += '<p class="quiz__question" tabindex="-1" data-quiz-focus>' + cat.question + '</p>' +
          '<div class="quiz__options" role="group" aria-label="' + cat.question + '">';
        cat.options.forEach(function (opt, i) {
          html +=
            '<button class="quiz__option" type="button" data-quiz-option="' + i + '">' +
              '<span class="quiz__option-icon" aria-hidden="true">0' + (i + 1) + '</span>' +
              '<span class="quiz__option-text"><b>' + opt.label + '</b><small>' + opt.hint + '</small></span>' +
              '<span class="quiz__option-arrow" aria-hidden="true">→</span>' +
            '</button>';
        });
        html += '</div>' +
          '<div class="quiz__foot">' +
            '<button class="quiz__back" type="button" data-quiz-back>← Назад</button>' +
            '<span class="quiz__hint">Остался один вопрос</span>' +
          '</div>';
      } else {
        var catResult = CATEGORIES[answers.category];
        var optResult = catResult.options[answers.option];
        label = "Готово";
        barWidth = "100%";
        html = renderResult(catResult, optResult);
      }

      quizBody.innerHTML = html;
      if (stepLabel) stepLabel.textContent = label;
      if (progressBar) progressBar.style.width = barWidth;

      /* перезапуск анимации появления и фокус на заголовке шага */
      quizBody.style.animation = "none";
      void quizBody.offsetWidth;
      quizBody.style.animation = "";

      var focusEl = quizBody.querySelector("[data-quiz-focus]");
      if (focusEl && focusEl.focus) {
        try { focusEl.focus({ preventScroll: true }); } catch (err) { focusEl.focus(); }
      }
    }

    quizBody.addEventListener("click", function (event) {
      var target = event.target;
      if (!target || !target.closest) return;

      var option = target.closest("[data-quiz-option]");
      if (option) {
        var index = parseInt(option.getAttribute("data-quiz-option"), 10);
        if (step === 0) {
          answers.category = index;
          answers.option = null;
          step = 1;
          render();
        } else if (step === 1) {
          answers.option = index;
          step = 2;
          render();
        }
        return;
      }

      if (target.closest("[data-quiz-back]")) {
        if (step === 2) step = 1;
        else if (step === 1) step = 0;
        render();
        return;
      }

      if (target.closest("[data-quiz-restart]")) {
        step = 0;
        answers.category = null;
        answers.option = null;
        render();
      }
    });

    render();
  })();

  /* ===== Форма заявки ===== */
  var form = document.getElementById("leadForm");
  if (!form) return;

  var status = document.getElementById("formStatus");
  var lastMessage = "";

  function copyText(text) {
    function legacyCopy() {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
      document.body.removeChild(area);
      return ok;
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(legacyCopy);
    }
    return Promise.resolve(legacyCopy());
  }

  function renderStatus(kind, title, text, actions, message) {
    if (!status) return;
    status.className = "form-status is-visible form-status--" + kind;
    status.innerHTML = "";

    var line = document.createElement("p");
    var strong = document.createElement("strong");
    strong.textContent = title;
    line.appendChild(strong);
    if (text) line.appendChild(document.createTextNode(" " + text));
    status.appendChild(line);

    if (message) {
      var box = document.createElement("p");
      box.className = "form-status__msg";
      box.textContent = message;
      status.appendChild(box);
    }

    if (actions && actions.length) {
      var bar = document.createElement("div");
      bar.className = "form-status__actions";
      actions.forEach(function (action) {
        var el;
        if (action.href) {
          el = document.createElement("a");
          el.href = action.href;
          if (action.external) {
            el.target = "_blank";
            el.rel = "noopener";
          }
        } else {
          el = document.createElement("button");
          el.type = "button";
          el.addEventListener("click", action.onClick);
        }
        el.className = "btn " + (action.primary ? "btn--primary" : "btn--ghost");
        el.textContent = action.label;
        bar.appendChild(el);
      });
      status.appendChild(bar);
    }
  }

  function markInvalid(field, invalid) {
    if (!field) return;
    if (invalid) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    var nameField = form.elements.leadName;
    var phoneField = form.elements.leadPhone;
    var typeField = form.elements.leadType;
    var commentField = form.elements.leadComment;
    var consentField = form.elements.leadConsent;

    var name = (nameField.value || "").trim();
    var phone = (phoneField.value || "").trim();
    var digits = phone.replace(/\D/g, "");
    var type = typeField && typeField.value ? typeField.value : "не выбрано";
    var comment = (commentField.value || "").trim();

    var nameBad = name.length < 2;
    var phoneBad = digits.length < 10;
    var consentBad = consentField && !consentField.checked;

    markInvalid(nameField, nameBad);
    markInvalid(phoneField, phoneBad);
    markInvalid(consentField, !!consentBad);

    if (nameBad || phoneBad || consentBad) {
      var problems = [];
      if (nameBad) problems.push("укажите имя");
      if (phoneBad) problems.push("проверьте номер телефона (не меньше 10 цифр)");
      if (consentBad) problems.push("отметьте согласие на обработку данных");
      renderStatus("err", "Проверьте форму:", problems.join("; ") + ".");
      var firstBad = nameBad ? nameField : (phoneBad ? phoneField : consentField);
      if (firstBad && firstBad.focus) firstBad.focus();
      return;
    }

    var lines = [
      "Заявка с сайта",
      "Имя: " + name,
      "Телефон: " + phone,
      "Что нужно: " + type
    ];
    if (comment) lines.push("Комментарий: " + comment);
    lastMessage = lines.join("\n");

    var waLink = FORM_SETTINGS.whatsapp
      ? "https://wa.me/" + FORM_SETTINGS.whatsapp.replace(/\D/g, "") + "?text=" + encodeURIComponent(lastMessage)
      : "";
    var tgLink = FORM_SETTINGS.telegram
      ? "https://t.me/" + FORM_SETTINGS.telegram.replace(/^@/, "")
      : "";

    /* Запасной способ (сайт открыт с компьютера или без обработки форм):
       копируем текст заявки, чтобы его отправили в ВК / WhatsApp / Telegram. */
    function sendManually() {
      copyText(lastMessage).then(function () {
        var actions = [
          {
            label: "Скопировать ещё раз",
            onClick: function () {
              copyText(lastMessage).then(function (ok) {
                var hint = status.querySelector(".form-status__copy-hint");
                if (hint) hint.textContent = ok ? " Текст заявки скопирован." : " Не удалось скопировать — выделите текст заявки выше вручную.";
              });
            }
          }
        ];

        if (waLink) {
          actions.unshift({ label: "Открыть WhatsApp", href: waLink, external: true, primary: true });
        }
        if (tgLink) {
          actions.push({ label: "Открыть Telegram", href: tgLink, external: true });
        }
        if (FORM_SETTINGS.vk) {
          actions.push({ label: "Написать в ВК", href: FORM_SETTINGS.vk, external: true, primary: !waLink });
        }

        var text;
        if (waLink) {
          text = "Текст заявки скопирован — вставьте его в чат WhatsApp и отправьте. Если чат не открылся, нажмите кнопку ниже.";
        } else if (tgLink) {
          text = "Текст заявки скопирован — откройте Telegram, вставьте заявку в чат и отправьте.";
        } else {
          text = "Текст заявки скопирован в буфер обмена. Откройте чат ВКонтакте или позвоните нам, а заявку вставьте в сообщение.";
        }

        renderStatus("ok", "Заявка готова.", text, actions, lastMessage);
        var hintEl = document.createElement("span");
        hintEl.className = "form-status__copy-hint";
        status.appendChild(hintEl);

        if (waLink) {
          window.open(waLink, "_blank", "noopener");
        }
      });
    }

    /* На Netlify с включённой обработкой форм Netlify сам вставляет в форму
       скрытое поле form-name — тогда отправляем заявку прямо туда
       (она появится в кабинете Netlify, раздел Forms). */
    var netlifyReady = location.protocol !== "file:" &&
      !!form.querySelector('input[name="form-name"]');

    if (!netlifyReady) {
      sendManually();
      return;
    }

    var data = new URLSearchParams();
    data.set("form-name", "leadForm");
    data.set("bot-field", (form.elements["bot-field"] && form.elements["bot-field"].value) || "");
    data.set("leadName", name);
    data.set("leadPhone", phone);
    data.set("leadType", type);
    data.set("leadComment", comment);
    data.set("leadConsent", consentField && consentField.checked ? "Да" : "Нет");

    var submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: data.toString()
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      if (submitBtn) submitBtn.disabled = false;
      form.reset();
      renderStatus(
        "ok",
        "Заявка отправлена.",
        "Спасибо! Мы получили вашу заявку и свяжемся с вами. Если удобнее — позвоните или напишите в ВК.",
        FORM_SETTINGS.vk ? [{ label: "Написать в ВК", href: FORM_SETTINGS.vk, external: true }] : [],
        ""
      );
    }).catch(function () {
      if (submitBtn) submitBtn.disabled = false;
      sendManually();
    });
  });
})();

/* ==========================================================================
   DNCC Redesign — Interactive Prototype Controller (WCAG, i18n, Search, Hub)
   ========================================================================== */

(function () {
  const DATA = window.DNCC_DATA;
  const state = {
    lang: localStorage.getItem("dncc_lang") || "bn",
    fontScale: parseFloat(localStorage.getItem("dncc_font_scale") || "1"),
    highContrast: localStorage.getItem("dncc_hc") === "1",
    readingGuide: false,
    noticeTab: "all",
    innerCat: (window.location.hash || "#tax").replace("#", "") || "tax"
  };

  if (!DATA.innerCategories[state.innerCat]) state.innerCat = "tax";

  const ICONS = {
    building: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-8h6v8"/></svg>`,
    briefcase: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    idcard: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M14 10h4M14 14h3"/></svg>`,
    heart: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-8-5.5-8-11.5A5.2 5.2 0 0 1 9.2 4C10.8 4 12 5 12 5s1.2-1 2.8-1A5.2 5.2 0 0 1 20 9.5C20 15.5 12 21 12 21Z"/></svg>`,
    calendar: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>`,
    shield: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 4.9 3.4 9.4 8 10.5 4.6-1.1 8-5.6 8-10.5V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg>`
  };

  function t(key) {
    return (DATA.i18n[state.lang] && DATA.i18n[state.lang][key]) || key;
  }

  function applyAccessibility() {
    document.documentElement.lang = state.lang;
    document.documentElement.style.setProperty("--font-scale", String(state.fontScale));
    document.documentElement.classList.toggle("high-contrast", state.highContrast);
    document.body.classList.toggle("reading-guide-on", state.readingGuide);

    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      const active = btn.getAttribute("data-lang-btn") === state.lang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const hcBtn = document.getElementById("btn-contrast");
    if (hcBtn) hcBtn.setAttribute("aria-pressed", String(state.highContrast));

    const rgBtn = document.getElementById("btn-guide");
    if (rgBtn) rgBtn.setAttribute("aria-pressed", String(state.readingGuide));
  }

  function applyTranslations() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
    });
  }

  function renderServicesGrid() {
    const grid = document.getElementById("services-grid");
    if (!grid) return;
    grid.innerHTML = DATA.services.map((s) => `
      <a class="service-card" href="${s.href}">
        <div class="service-card-top">
          <div class="service-icon-box ${s.tone === "emerald" ? "" : s.tone}">
            ${ICONS[s.icon]}
          </div>
          <span class="status-pill ${s.statusClass}">${s.status[state.lang]}</span>
        </div>
        <h3 class="service-card-title">${s.title[state.lang]}</h3>
        <p class="service-card-desc">${s.desc[state.lang]}</p>
        <div class="service-card-meta">
          <span>${s.sla[state.lang]}</span>
          <span class="service-cta">${s.cta[state.lang]} →</span>
        </div>
      </a>
    `).join("");
  }

  function renderNotices() {
    const list = document.getElementById("notice-list");
    if (!list) return;
    const filtered = state.noticeTab === "all"
      ? DATA.notices
      : DATA.notices.filter((n) => n.cat === state.noticeTab);

    list.innerHTML = filtered.map((n) => `
      <article class="notice-row">
        <div class="notice-main">
          <div class="notice-date-box">
            <div class="notice-date-day">${n.day[state.lang]}</div>
            <div class="notice-date-mo">${n.month[state.lang]}</div>
          </div>
          <div>
            <h3 class="notice-title">${n.title[state.lang]}</h3>
            <div class="notice-meta">
              <span class="status-pill ${n.tagClass}">${n.tag[state.lang]}</span>
            </div>
          </div>
        </div>
        <a href="#notices" class="pdf-pill" aria-label="Download PDF">PDF ↓</a>
      </article>
    `).join("");

    document.querySelectorAll("[data-notice-tab]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-notice-tab") === state.noticeTab);
    });
  }

  function renderZoneFinder() {
    const sel = document.getElementById("zone-select");
    const out = document.getElementById("zone-result");
    if (!sel || !out) return;
    const prev = sel.value || "1";
    sel.innerHTML = DATA.zones.map((z) =>
      `<option value="${z.id}">${state.lang === "bn" ? z.bn : z.en} (${state.lang === "bn" ? z.wards : z.wardsEn})</option>`
    ).join("");
    sel.value = prev;

    const z = DATA.zones.find((item) => String(item.id) === sel.value) || DATA.zones[0];
    out.innerHTML = `
      <div class="zone-result-name">${state.lang === "bn" ? `আঞ্চলিক নির্বাহী কর্মকর্তার কার্যালয়, ${z.bn}` : `Regional Executive Officer, ${z.en}`}</div>
      <div class="zone-result-meta">${state.lang === "bn" ? "অন্তর্ভুক্ত ওয়ার্ড" : "Covered Wards"}: <strong>${state.lang === "bn" ? z.wards : z.wardsEn}</strong></div>
      <div class="zone-result-meta">${state.lang === "bn" ? "ঠিকানা" : "Address"}: ${state.lang === "bn" ? z.office : z.officeEn}</div>
      <div class="zone-result-meta">${state.lang === "bn" ? "ফোন" : "Phone"}: <strong>${z.phone}</strong></div>
    `;
  }

  function renderLeaders() {
    const grid = document.getElementById("leadership-grid");
    if (!grid) return;
    grid.innerHTML = DATA.leaders.map((l) => `
      <article class="leader-card">
        <div class="leader-avatar" aria-hidden="true">${l.initials}</div>
        <span class="leader-role">${l.role[state.lang]}</span>
        <h3 class="leader-name">${l.name[state.lang]}</h3>
        <p class="leader-org">${l.org[state.lang]}</p>
      </article>
    `).join("");
  }

  function renderHotlines() {
    const strip = document.getElementById("hotline-strip-grid");
    if (strip) {
      strip.innerHTML = DATA.hotlines.slice(0, 7).map((h) => `
        <a class="hotline-card ${h.primary ? "primary-hotline" : ""}" href="tel:${h.num}">
          <span class="hotline-num">${state.lang === "bn" ? h.bnNum : h.num}</span>
          <span class="hotline-name">${h[state.lang]}</span>
        </a>
      `).join("");
    }
    renderAllHotlinesModal("");
  }

  function renderAllHotlinesModal(query) {
    const list = document.getElementById("all-hotlines-list");
    if (!list) return;
    const q = (query || "").trim().toLowerCase();
    const items = DATA.hotlines.filter((h) =>
      !q || h.num.includes(q) || h.bnNum.includes(q) || h.bn.toLowerCase().includes(q) || h.en.toLowerCase().includes(q)
    );
    list.innerHTML = items.map((h) => `
      <a class="all-hotline-item" href="tel:${h.num}">
        <span>${h[state.lang]}</span>
        <strong>${state.lang === "bn" ? h.bnNum : h.num}</strong>
      </a>
    `).join("");
  }

  function setupSmartSearch() {
    const input = document.getElementById("hero-search-input");
    const drop = document.getElementById("search-dropdown");
    if (!input || !drop) return;

    function runFilter(val) {
      const q = val.trim().toLowerCase();
      if (!q) {
        drop.classList.remove("open");
        return;
      }
      const matches = DATA.services.filter((s) =>
        s.title.bn.toLowerCase().includes(q) ||
        s.title.en.toLowerCase().includes(q) ||
        s.desc.bn.toLowerCase().includes(q) ||
        s.desc.en.toLowerCase().includes(q)
      );
      if (!matches.length) {
        drop.innerHTML = `<div class="search-result-item"><span>${state.lang === "bn" ? "কোনো সরাসরি সেবা পাওয়া যায়নি। ১৬১০৬ নম্বরে কল করুন।" : "No matching service found. Call 16106 for assistance."}</span></div>`;
      } else {
        drop.innerHTML = matches.map((m) => `
          <a class="search-result-item" href="${m.href}">
            <span class="search-result-title">${m.title[state.lang]}</span>
            <span class="search-result-cat">${m.status[state.lang]}</span>
          </a>
        `).join("");
      }
      drop.classList.add("open");
    }

    input.addEventListener("input", () => runFilter(input.value));
    input.addEventListener("focus", () => { if (input.value) runFilter(input.value); });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".hero-search-wrap")) drop.classList.remove("open");
    });

    document.querySelectorAll("[data-chip-query]").forEach((chip) => {
      chip.addEventListener("click", () => {
        input.value = chip.textContent.trim();
        runFilter(input.value);
        input.focus();
      });
    });
  }

  /* ================= INNER PAGE: SERVICES HUB ================= */
  function renderInnerHub() {
    const cardsEl = document.getElementById("inner-action-cards");
    if (!cardsEl) return;

    const catObj = DATA.innerCategories[state.innerCat] || DATA.innerCategories.tax;
    document.querySelectorAll("[data-cat-tab]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-cat-tab") === state.innerCat);
    });

    cardsEl.innerHTML = catObj.cards.map((c) => `
      <article class="action-card">
        <span class="status-pill status-online" style="align-self:flex-start">${c.badge[state.lang]}</span>
        <h3>${c.title[state.lang]}</h3>
        <p>${c.desc[state.lang]}</p>
        <a href="login.html" class="btn btn-primary btn-sm" style="margin-top:6px">${c.cta[state.lang]} →</a>
      </article>
    `).join("");

    const docsEl = document.getElementById("inner-docs-list");
    if (docsEl) {
      docsEl.innerHTML = catObj.docs.map((d) => `<li>✓ <span>${d[state.lang]}</span></li>`).join("");
    }

    const slaBody = document.getElementById("sla-table-body");
    if (slaBody) {
      slaBody.innerHTML = catObj.sla.map((r) => `
        <tr>
          <td><strong>${state.lang === "bn" ? r.sBn : r.sEn}</strong></td>
          <td>${state.lang === "bn" ? r.feeBn : r.feeEn}</td>
          <td><span class="status-pill status-online">${state.lang === "bn" ? r.timeBn : r.timeEn}</span></td>
          <td>${state.lang === "bn" ? r.offBn : r.offEn}</td>
        </tr>
      `).join("");
    }

    const faqEl = document.getElementById("faq-list");
    if (faqEl) {
      faqEl.innerHTML = DATA.faqs.map((f, idx) => `
        <div class="faq-item ${idx === 0 ? "open" : ""}">
          <button type="button" class="faq-q" aria-expanded="${idx === 0}">
            <span>${state.lang === "bn" ? f.qBn : f.qEn}</span>
            <span aria-hidden="true">${idx === 0 ? "−" : "+"}</span>
          </button>
          <div class="faq-a">${state.lang === "bn" ? f.aBn : f.aEn}</div>
        </div>
      `).join("");
      faqEl.querySelectorAll(".faq-q").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = btn.closest(".faq-item");
          const isOpen = item.classList.toggle("open");
          btn.setAttribute("aria-expanded", String(isOpen));
          btn.lastElementChild.textContent = isOpen ? "−" : "+";
        });
      });
    }
  }

  function setupEstimatorAndTracker() {
    const estBtn = document.getElementById("est-calc-btn");
    const estVal = document.getElementById("est-val-input");
    const estType = document.getElementById("est-type-select");
    const estOut = document.getElementById("est-result-box");

    function calc() {
      if (!estVal || !estOut) return;
      const annual = Math.max(10000, parseFloat(estVal.value || "240000"));
      const rate = estType && estType.value === "commercial" ? 0.14 : 0.12;
      const baseTax = Math.round(annual * rate);
      const rebate = Math.round(baseTax * 0.10);
      const net = baseTax - rebate;
      estOut.innerHTML = `
        <div style="font-size:0.8rem;font-weight:700;color:var(--brand-900)">
          ${state.lang === "bn" ? "১০% সময়মতো পরিশোধ রিবেটসহ প্রদেয় বার্ষিক কর" : "Estimated Annual Tax (with 10% Early Rebate)"}
        </div>
        <div class="estimator-amount">৳ ${net.toLocaleString()}</div>
        <div style="font-size:0.82rem;color:var(--ink-700);margin-top:4px">
          ${state.lang === "bn"
            ? `মূল কর (${Math.round(rate * 100)}%): ৳${baseTax.toLocaleString()} · রিবেট সাশ্রয়: ৳${rebate.toLocaleString()}`
            : `Base Tax (${Math.round(rate * 100)}%): BDT ${baseTax.toLocaleString()} · Early Rebate Saved: BDT ${rebate.toLocaleString()}`}
        </div>
      `;
    }

    if (estBtn) estBtn.addEventListener("click", calc);
    if (estVal) estVal.addEventListener("input", calc);
    if (estType) estType.addEventListener("change", calc);
    calc();

    const trForm = document.getElementById("tracker-form");
    const trInput = document.getElementById("tracker-input");
    const trOut = document.getElementById("tracker-output");
    if (trForm && trInput && trOut) {
      trForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const code = (trInput.value || "DNCC-2026-84921").trim().toUpperCase();
        trOut.innerHTML = `
          <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <strong>${code}</strong>
            <span style="color:#a7f3d0">${state.lang === "bn" ? "অঞ্চল-১ (উত্তরা) · ফি পরিশোধ অপেক্ষমাণ" : "Zone 1 (Uttara) · Awaiting Digital Payment"}</span>
          </div>
          <div class="tracker-steps">
            <div class="t-step done">${state.lang === "bn" ? "১. গৃহীত ✓" : "1. Received ✓"}</div>
            <div class="t-step done">${state.lang === "bn" ? "২. যাচাই ✓" : "2. Verified ✓"}</div>
            <div class="t-step current">${state.lang === "bn" ? "৩. ফি পরিশোধ" : "3. Fee Payment"}</div>
            <div class="t-step">${state.lang === "bn" ? "৪. কিউআর সনদ" : "4. QR Receipt"}</div>
          </div>
        `;
      });
    }
  }

  function renderAll() {
    applyAccessibility();
    applyTranslations();
    renderServicesGrid();
    renderNotices();
    renderZoneFinder();
    renderLeaders();
    renderHotlines();
    renderInnerHub();
  }

  /* ================= GLOBAL EVENT LISTENERS ================= */
  document.addEventListener("DOMContentLoaded", () => {
    renderAll();
    setupSmartSearch();
    setupEstimatorAndTracker();

    // Language switch
    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lang = btn.getAttribute("data-lang-btn");
        localStorage.setItem("dncc_lang", state.lang);
        renderAll();
        setupEstimatorAndTracker();
      });
    });

    // Font resizer
    const fDec = document.getElementById("btn-font-dec");
    const fRes = document.getElementById("btn-font-reset");
    const fInc = document.getElementById("btn-font-inc");
    if (fDec) fDec.addEventListener("click", () => {
      state.fontScale = Math.max(0.88, +(state.fontScale - 0.08).toFixed(2));
      localStorage.setItem("dncc_font_scale", String(state.fontScale));
      applyAccessibility();
    });
    if (fRes) fRes.addEventListener("click", () => {
      state.fontScale = 1;
      localStorage.setItem("dncc_font_scale", "1");
      applyAccessibility();
    });
    if (fInc) fInc.addEventListener("click", () => {
      state.fontScale = Math.min(1.24, +(state.fontScale + 0.08).toFixed(2));
      localStorage.setItem("dncc_font_scale", String(state.fontScale));
      applyAccessibility();
    });

    // High contrast & reading guide
    const hcBtn = document.getElementById("btn-contrast");
    if (hcBtn) hcBtn.addEventListener("click", () => {
      state.highContrast = !state.highContrast;
      localStorage.setItem("dncc_hc", state.highContrast ? "1" : "0");
      applyAccessibility();
    });

    const rgBtn = document.getElementById("btn-guide");
    const guideBar = document.getElementById("reading-guide");
    if (rgBtn) rgBtn.addEventListener("click", () => {
      state.readingGuide = !state.readingGuide;
      applyAccessibility();
    });
    if (guideBar) {
      window.addEventListener("mousemove", (e) => {
        if (state.readingGuide) guideBar.style.top = `${e.clientY}px`;
      });
    }

    // Mobile drawer
    const mobBtn = document.getElementById("mobile-menu-btn");
    const mobDrawer = document.getElementById("mobile-drawer");
    if (mobBtn && mobDrawer) {
      mobBtn.addEventListener("click", () => {
        const open = mobDrawer.classList.toggle("open");
        mobBtn.setAttribute("aria-expanded", String(open));
      });
    }

    // Notice tabs
    document.querySelectorAll("[data-notice-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.noticeTab = btn.getAttribute("data-notice-tab");
        renderNotices();
      });
    });

    // Zone select
    const zSel = document.getElementById("zone-select");
    if (zSel) zSel.addEventListener("change", renderZoneFinder);

    // Inner page category tabs
    document.querySelectorAll("[data-cat-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.innerCat = btn.getAttribute("data-cat-tab");
        renderInnerHub();
      });
    });

    // Hotlines modal
    const openHl = document.getElementById("btn-open-hotlines");
    const modalHl = document.getElementById("hotlines-modal");
    const closeHl = document.getElementById("btn-close-hotlines");
    const searchHl = document.getElementById("hotline-search-input");
    if (openHl && modalHl) {
      openHl.addEventListener("click", () => modalHl.classList.add("open"));
    }
    if (closeHl && modalHl) {
      closeHl.addEventListener("click", () => modalHl.classList.remove("open"));
    }
    if (modalHl) {
      modalHl.addEventListener("click", (e) => {
        if (e.target === modalHl) modalHl.classList.remove("open");
      });
    }
    if (searchHl) {
      searchHl.addEventListener("input", () => renderAllHotlinesModal(searchHl.value));
    }
  });
})();

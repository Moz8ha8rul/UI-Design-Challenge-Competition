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

  // In-memory state for Animal Welfare Complaint Box uploads & latest receipt
  const awState = {
    files: [], // { id, file, url, isVideo, name, sizeLabel }
    lastReceipt: null
  };

  function getSavedAwReports() {
    try {
      return JSON.parse(localStorage.getItem("dncc_aw_reports") || "[]");
    } catch {
      return [];
    }
  }

  function saveAwReport(report) {
    const existing = getSavedAwReports();
    existing.unshift(report);
    try {
      localStorage.setItem("dncc_aw_reports", JSON.stringify(existing.slice(0, 10)));
    } catch {
      // Ignore storage quota errors
    }
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getAwCopy(lang) {
    if (lang === "en") {
      return {
        kicker: "DNCC Veterinary & Animal Welfare Cell · Animal Welfare Act, 2019 (Sec. 6 & 7)",
        title: "Stray / Street Animal Welfare — Designated Complaint Box",
        subtitle: "Report physical abuse, beating, hitting, poisoning, or cruelty against stray dogs, cats, or street animals with recorded video or photo evidence.",
        animalLabel: "Which street animal was affected?",
        animals: [
          { val: "dog", emoji: "🐕", label: "Stray Dog" },
          { val: "cat", emoji: "🐈", label: "Stray Cat" },
          { val: "bird", emoji: "🐦", label: "Bird / Wildlife" },
          { val: "other", emoji: "🐾", label: "Other Street Animal" }
        ],
        incidentLabel: "Type of Abuse / Complaint *",
        incidents: [
          { val: "abuse_beating", label: "Physical Abuse / Beating / Hitting a Stray Animal" },
          { val: "poisoning", label: "Poisoning or Illegal Relocation / Culling" },
          { val: "hit_and_run", label: "Hit-and-Run / Critical Injury Requiring Rescue" },
          { val: "trapped", label: "Trapped, Starved, or Abandoned Animal" }
        ],
        urgencyLabel: "Urgency Level",
        urgencies: [
          { val: "urgent", label: "Urgent — Ongoing Abuse or Severely Injured" },
          { val: "high", label: "High — Recorded Video / Photo Evidence Attached" },
          { val: "standard", label: "Standard — Rescue, Medical Aid, or Follow-Up" }
        ],
        uploadLabel: "Upload Recorded Video or Photo Evidence (Recommended)",
        uploadTitle: "Drop recorded video clip or photos here, or click to browse",
        uploadSub: "Supports MP4, MOV, WebM videos & JPG, PNG, WebP photos · Multiple files allowed · Encrypted for Animal Welfare Cell review",
        uploadInvalid: "Only video (MP4/MOV/WebM) or image (JPG/PNG/WebP) files are accepted.",
        zoneLabel: "DNCC Regional Zone *",
        locationLabel: "Exact Location / Ward / Road / Landmark *",
        locationPlaceholder: "e.g., Road 11, Block E, Banani (near Mosque Gate)",
        datetimeLabel: "Incident Date & Time",
        descLabel: "Describe What Happened & Perpetrator Details *",
        descPlaceholder: "Describe the abuse (e.g., person hit/beat a stray dog or cat), current condition of the animal, or any identifying details / vehicle number...",
        anonToggle: "Keep my identity confidential (Anonymous Whistleblower Protection)",
        anonHint: "Your name and phone number are optional when anonymous reporting is checked.",
        nameLabel: "Your Name (Optional)",
        namePlaceholder: "Optional if anonymous",
        phoneLabel: "Mobile Number for SMS Updates (Optional)",
        phonePlaceholder: "01XXXXXXXXX (Optional)",
        legalNote: "Under the Bangladesh Animal Welfare Act, 2019, cruelty, beating, or killing stray dogs/cats is a punishable offense (imprisonment & fine). Verified video complaints are escalated to DNCC Mobile Court & Police (999).",
        submitBtn: "Submit Confidential Complaint & Upload Evidence →",
        errRequired: "Please enter the incident location and a short description of what happened.",
        receiptBadge: "Complaint Logged · Priority Queue",
        receiptTitle: "Stray Animal Welfare Complaint Received",
        receiptSub: "Your report and attached evidence have been securely routed to the DNCC Veterinary & Animal Welfare Cell.",
        receiptTrackLabel: "Official Tracking ID",
        copyBtn: "Copy ID",
        copiedBtn: "Copied ✓",
        assignedLabel: "Assigned Unit",
        evidenceLabel: "Evidence Attached",
        noEvidence: "No media attached (Field verification scheduled)",
        privacyLabel: "Reporter Privacy",
        anonStatus: "Anonymous (Identity Protected)",
        namedStatus: "Contact Provided for SMS Updates",
        trackNowBtn: "Track Live Status →",
        newReportBtn: "Submit Another Report",
        recentTitle: "Your Recent Animal Welfare Reports (This Device)",
        trackShort: "Track",
        removeFile: "Remove file"
      };
    }
    return {
      kicker: "ডিএনসিসি ভেটেরিনারি ও প্রাণী কল্যাণ সেল · প্রাণী কল্যাণ আইন, ২০১৯ (ধারা ৬ ও ৭)",
      title: "পথপ্রাণী কল্যাণ ও নির্যাতন অভিযোগ বক্স",
      subtitle: "পথকুকুর, পথবিড়াল বা যেকোনো সড়কের প্রাণীকে মারধর, আঘাত, বিষপ্রয়োগ বা নির্যাতনের ধারণকৃত ভিডিও বা ছবিসহ নিরাপদে অভিযোগ দাখিল করুন।",
      animalLabel: "কোন পথপ্রাণী নির্যাতনের শিকার হয়েছে?",
      animals: [
        { val: "dog", emoji: "🐕", label: "পথকুকুর" },
        { val: "cat", emoji: "🐈", label: "পথবিড়াল" },
        { val: "bird", emoji: "🐦", label: "পাখি / বন্যপ্রাণী" },
        { val: "other", emoji: "🐾", label: "অন্যান্য পথপ্রাণী" }
      ],
      incidentLabel: "অভিযোগ বা নির্যাতনের ধরণ *",
      incidents: [
        { val: "abuse_beating", label: "শারীরিক নির্যাতন / পথকুকুর বা বিড়ালকে মারধর ও আঘাত" },
        { val: "poisoning", label: "বিষপ্রয়োগ বা অবৈধভাবে অপসারণ / নিধন" },
        { val: "hit_and_run", label: "সড়ক দুর্ঘটনায় গুরুতর আহত (জরুরি উদ্ধার প্রয়োজন)" },
        { val: "trapped", label: "আটকে রাখা, অনাহারে রাখা বা পরিত্যক্ত প্রাণী" }
      ],
      urgencyLabel: "জরুরি মাত্রা",
      urgencies: [
        { val: "urgent", label: "অতি জরুরি — নির্যাতন চলছে বা প্রাণী গুরুতর আহত" },
        { val: "high", label: "গুরুতর — ধারণকৃত ভিডিও / ছবি প্রমাণ সংযুক্ত" },
        { val: "standard", label: "সাধারণ — উদ্ধার, চিকিৎসা বা ফলো-আপ প্রয়োজন" }
      ],
      uploadLabel: "ধারণকৃত ভিডিও বা ছবি প্রমাণ আপলোড করুন (প্রস্তাবিত)",
      uploadTitle: "নির্যাতনের ভিডিও ক্লিপ বা ছবি এখানে ড্র্যাগ করুন অথবা ক্লিক করে বাছাই করুন",
      uploadSub: "MP4, MOV, WebM ভিডিও এবং JPG, PNG, WebP ছবি সমর্থিত · একাধিক ফাইল দেওয়া যাবে · এনক্রিপ্টেড ও সুরক্ষিত",
      uploadInvalid: "শুধুমাত্র ভিডিও (MP4/MOV/WebM) অথবা ছবি (JPG/PNG/WebP) ফাইল আপলোড করা যাবে।",
      zoneLabel: "ডিএনসিসি অঞ্চল নির্বাচন করুন *",
      locationLabel: "ঘটনাস্থলের সুনির্দিষ্ট ঠিকানা / ওয়ার্ড / সড়ক *",
      locationPlaceholder: "যেমন: রোড ১১, ব্লক ই, বনানী (মসজিদ গেটের সামনে)",
      datetimeLabel: "ঘটনার তারিখ ও সময়",
      descLabel: "ঘটনার বিবরণ ও নির্যাতনকারীর তথ্য *",
      descPlaceholder: "কী ঘটেছে তা সংক্ষেপে লিখুন (যেমন: একজন ব্যক্তি পথকুকুর/বিড়ালটিকে লাঠি দিয়ে মারধর করেছে), প্রাণীটির বর্তমান অবস্থা বা গাড়ির নম্বর...",
      anonToggle: "আমার পরিচয় গোপন রাখুন (Anonymous Whistleblower Protection)",
      anonHint: "গোপন অভিযোগ চালু থাকলে আপনার নাম ও মোবাইল নম্বর দেওয়া বাধ্যতামূলক নয়।",
      nameLabel: "আপনার নাম (ঐচ্ছিক)",
      namePlaceholder: "গোপন রাখতে চাইলে খালি রাখুন",
      phoneLabel: "এসএমএস আপডেটের জন্য মোবাইল নম্বর (ঐচ্ছিক)",
      phonePlaceholder: "০১XXXXXXXXX (ঐচ্ছিক)",
      legalNote: "বাংলাদেশ প্রাণী কল্যাণ আইন, ২০১৯ অনুযায়ী পথকুকুর, বিড়াল বা যেকোনো প্রাণীকে মারধর, অঙ্গহানি বা হত্যা দণ্ডনীয় অপরাধ (কারাদণ্ড ও অর্থদণ্ড)। ভিডিও প্রমাণসহ অভিযোগ দ্রুত ডিএনসিসি মোবাইল কোর্ট ও পুলিশে (৯৯৯) প্রেরণ করা হয়।",
      submitBtn: "নিরাপদে অভিযোগ ও ভিডিও জমা দিন →",
      errRequired: "অনুগ্রহ করে ঘটনাস্থলের ঠিকানা এবং ঘটনার সংক্ষিপ্ত বিবরণ লিখুন।",
      receiptBadge: "অভিযোগ নথিভুক্ত · অগ্রাধিকার তালিকা",
      receiptTitle: "পথপ্রাণী কল্যাণ অভিযোগ সফলভাবে গৃহীত হয়েছে",
      receiptSub: "আপনার অভিযোগ ও সংযুক্ত প্রমাণাদি ডিএনসিসি ভেটেরিনারি ও প্রাণী কল্যাণ সেলে সুরক্ষিতভাবে পাঠানো হয়েছে।",
      receiptTrackLabel: "অফিশিয়াল ট্র্যাকিং নম্বর",
      copyBtn: "কপি করুন",
      copiedBtn: "কপি হয়েছে ✓",
      assignedLabel: "দায়িত্বপ্রাপ্ত ইউনিট",
      evidenceLabel: "সংযুক্ত প্রমাণাদি",
      noEvidence: "কোনো মিডিয়া সংযুক্ত নয় (মাঠপর্যায়ে যাচাই করা হবে)",
      privacyLabel: "অভিযোগকারীর গোপনীয়তা",
      anonStatus: "গোপন (Anonymous — পরিচয় সুরক্ষিত)",
      namedStatus: "এসএমএস আপডেটের জন্য নম্বর সংরক্ষিত",
      trackNowBtn: "অভিযোগের অবস্থান ট্র্যাক করুন →",
      newReportBtn: "নতুন আরেকটি অভিযোগ দিন",
      recentTitle: "আপনার সাম্প্রতিক পথপ্রাণী অভিযোগসমূহ (এই ডিভাইসে)",
      trackShort: "ট্র্যাক",
      removeFile: "ফাইল মুছুন"
    };
  }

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
      const searchPool = [
        ...DATA.services,
        {
          id: "animal-welfare-box",
          href: "services.html#animal-welfare",
          status: { bn: "নির্ধারিত অভিযোগ বক্স", en: "Complaint Box" },
          title: {
            bn: "পথপ্রাণী কল্যাণ ও নির্যাতন অভিযোগ বক্স (কুকুর ও বিড়াল)",
            en: "Stray & Street Animal Welfare Complaint Box (Dogs & Cats)"
          },
          desc: {
            bn: "পথকুকুর, পথবিড়াল বা সড়কের প্রাণী মারধর, আঘাত ও নির্যাতনের ভিডিও/ছবি প্রমাণ আপলোড এবং দ্রুত উদ্ধার অভিযোগ।",
            en: "Report beating, hitting, cruelty, or abuse against stray dogs, cats, or street animals with video and photo evidence upload."
          }
        }
      ];
      const matches = searchPool.filter((s) =>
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
        <a href="${c.href || "login.html"}" class="btn btn-primary btn-sm" style="margin-top:6px">${c.cta[state.lang]} →</a>
      </article>
    `).join("");

    const awHost = document.getElementById("animal-complaint-box");
    if (awHost) {
      if (state.innerCat === "animal-welfare") {
        renderAnimalComplaintBox(awHost, { inModal: false });
      } else {
        awHost.innerHTML = "";
      }
    }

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

  /* ================= ANIMAL WELFARE COMPLAINT BOX ================= */
  function renderAnimalComplaintBox(container, opts) {
    if (!container) return;
    const inModal = Boolean(opts && opts.inModal);
    const c = getAwCopy(state.lang);
    const zoneOptions = DATA.zones.map((z) =>
      `<option value="${z.id}">${state.lang === "bn" ? z.bn : z.en} (${state.lang === "bn" ? z.wards : z.wardsEn})</option>`
    ).join("");

    const nowLocal = new Date();
    nowLocal.setMinutes(nowLocal.getMinutes() - nowLocal.getTimezoneOffset());
    const defaultDt = nowLocal.toISOString().slice(0, 16);

    const recentReports = getSavedAwReports();
    const recentHtml = recentReports.length ? `
      <div class="aw-recent-list">
        <strong style="font-size:0.85rem;color:var(--ink-700)">${c.recentTitle}</strong>
        ${recentReports.slice(0, 3).map((r) => `
          <div class="aw-recent-item">
            <div>
              <strong>${escapeHtml(r.id)}</strong> ·
              <span>${escapeHtml(r.location)}</span>
              <span class="status-pill status-online" style="margin-left:6px">${r.evidenceCount > 0 ? `${r.evidenceCount} ${state.lang === "bn" ? "মিডিয়া" : "Media"}` : (state.lang === "bn" ? "নথিভুক্ত" : "Logged")}</span>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-track-aw-id="${escapeHtml(r.id)}">${c.trackShort} →</button>
          </div>
        `).join("")}
      </div>
    ` : "";

    if (awState.lastReceipt) {
      const r = awState.lastReceipt;
      const zoneObj = DATA.zones.find((z) => String(z.id) === String(r.zoneId)) || DATA.zones[0];
      const zoneLabel = state.lang === "bn" ? zoneObj.bn : zoneObj.en;
      const trackHref = `services.html?track=${encodeURIComponent(r.id)}#animal-welfare`;
      container.innerHTML = `
        <div class="aw-box ${inModal ? "aw-in-modal" : ""}">
          <div class="aw-receipt-card" role="status" aria-live="polite">
            <span class="status-pill status-online" style="align-self:flex-start">✓ ${c.receiptBadge}</span>
            <h3 class="aw-receipt-title">${c.receiptTitle}</h3>
            <p style="margin:0;font-size:0.9rem;color:var(--ink-700)">${c.receiptSub}</p>

            <div>
              <div style="font-size:0.78rem;font-weight:700;color:var(--ink-600);margin-bottom:4px">${c.receiptTrackLabel}</div>
              <div class="aw-receipt-id">
                <span>${escapeHtml(r.id)}</span>
                <button type="button" class="btn btn-secondary btn-sm" data-aw-copy="${escapeHtml(r.id)}">${c.copyBtn}</button>
              </div>
            </div>

            <div class="aw-form-row" style="font-size:0.86rem;color:var(--ink-700)">
              <div><strong>${c.assignedLabel}:</strong><br />${state.lang === "bn" ? `ডিএনসিসি ভেটেরিনারি ও প্রাণী কল্যাণ সেল (${zoneLabel})` : `DNCC Veterinary & Animal Welfare Cell (${zoneLabel})`}</div>
              <div><strong>${c.privacyLabel}:</strong><br />${r.anonymous ? c.anonStatus : c.namedStatus}</div>
              <div><strong>${c.evidenceLabel}:</strong><br />${r.evidenceCount > 0 ? `${r.evidenceCount} (${escapeHtml(r.evidenceNames.join(", "))})` : c.noEvidence}</div>
              <div><strong>${c.locationLabel.replace(" *", "")}:</strong><br />${escapeHtml(r.location)}</div>
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px">
              ${inModal
                ? `<a href="${trackHref}" class="btn btn-primary btn-sm">${c.trackNowBtn}</a>`
                : `<button type="button" class="btn btn-primary btn-sm" data-track-aw-id="${escapeHtml(r.id)}">${c.trackNowBtn}</button>`}
              <button type="button" class="btn btn-secondary btn-sm" data-aw-reset>${c.newReportBtn}</button>
            </div>
          </div>
          ${recentHtml}
        </div>
      `;
    } else {
      container.innerHTML = `
        <section class="aw-box ${inModal ? "aw-in-modal" : ""}" aria-label="${c.title}">
          ${inModal ? `
            <p style="margin:0 0 14px;font-size:0.9rem;color:var(--ink-600)">${c.subtitle}</p>
          ` : `
            <div class="aw-box-header">
              <div class="aw-box-header-left">
                <div class="aw-feature-icon" aria-hidden="true">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="11" cy="4" r="2" />
                    <circle cx="18" cy="8" r="2" />
                    <circle cx="20" cy="16" r="2" />
                    <circle cx="5" cy="8" r="2" />
                    <path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z" />
                  </svg>
                </div>
                <div>
                  <div class="aw-feature-kicker">${c.kicker}</div>
                  <h2 style="margin:0 0 4px;font-size:1.25rem;color:var(--ink-900)">${c.title}</h2>
                  <p style="margin:0;font-size:0.88rem;color:var(--ink-600)">${c.subtitle}</p>
                </div>
              </div>
            </div>
          `}

          <form class="aw-form" data-aw-form novalidate>
            <!-- 1. Animal Type Selector -->
            <div>
              <span class="form-label">${c.animalLabel}</span>
              <div class="aw-animal-pills">
                ${c.animals.map((a, idx) => `
                  <label class="aw-pill-option">
                    <input type="radio" name="aw_animal_${inModal ? "m" : "p"}" value="${a.val}" ${idx === 0 ? "checked" : ""} />
                    <span class="aw-pill-label">
                      <span class="aw-pill-emoji" aria-hidden="true">${a.emoji}</span>
                      <span>${a.label}</span>
                    </span>
                  </label>
                `).join("")}
              </div>
            </div>

            <!-- 2. Incident Type & Urgency -->
            <div class="aw-form-row">
              <div>
                <label class="form-label">${c.incidentLabel}</label>
                <select class="form-select" data-aw-incident>
                  ${c.incidents.map((i) => `<option value="${i.val}">${i.label}</option>`).join("")}
                </select>
              </div>
              <div>
                <label class="form-label">${c.urgencyLabel}</label>
                <select class="form-select" data-aw-urgency>
                  ${c.urgencies.map((u) => `<option value="${u.val}">${u.label}</option>`).join("")}
                </select>
              </div>
            </div>

            <!-- 3. Video / Photo Evidence Upload -->
            <div>
              <span class="form-label">${c.uploadLabel}</span>
              <div class="aw-upload-dropzone" data-aw-dropzone>
                <input type="file" class="aw-upload-input" data-aw-file-input accept="video/*,image/*" multiple aria-label="${c.uploadLabel}" />
                <div class="aw-upload-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                </div>
                <div class="aw-upload-title">${c.uploadTitle}</div>
                <div class="aw-upload-sub">${c.uploadSub}</div>
              </div>
              <div class="aw-error-msg" data-aw-file-err role="alert" style="margin-top:8px"></div>
              <div class="aw-preview-grid" data-aw-previews></div>
            </div>

            <!-- 4. Zone, Location & Date/Time -->
            <div class="aw-form-row">
              <div>
                <label class="form-label">${c.zoneLabel}</label>
                <select class="form-select" data-aw-zone>${zoneOptions}</select>
              </div>
              <div>
                <label class="form-label">${c.datetimeLabel}</label>
                <input type="datetime-local" class="form-input" data-aw-datetime value="${defaultDt}" />
              </div>
            </div>

            <div>
              <label class="form-label">${c.locationLabel}</label>
              <input type="text" class="form-input" data-aw-location placeholder="${c.locationPlaceholder}" required />
            </div>

            <div>
              <label class="form-label">${c.descLabel}</label>
              <textarea class="aw-textarea" data-aw-desc placeholder="${c.descPlaceholder}" required></textarea>
            </div>

            <!-- 5. Whistleblower Privacy & Optional Contact -->
            <div class="aw-anon-box">
              <label class="aw-anon-toggle">
                <input type="checkbox" data-aw-anon checked />
                <span>
                  ${c.anonToggle}
                  <span style="display:block;font-size:0.78rem;font-weight:400;color:var(--ink-600);margin-top:2px">${c.anonHint}</span>
                </span>
              </label>
              <div class="aw-form-row" data-aw-contact-fields style="display:none">
                <div>
                  <label class="form-label">${c.nameLabel}</label>
                  <input type="text" class="form-input" data-aw-name placeholder="${c.namePlaceholder}" />
                </div>
                <div>
                  <label class="form-label">${c.phoneLabel}</label>
                  <input type="tel" class="form-input" data-aw-phone placeholder="${c.phonePlaceholder}" />
                </div>
              </div>
            </div>

            <div class="aw-legal-note">⚖️ ${c.legalNote}</div>
            <div class="aw-error-msg" data-aw-err role="alert"></div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <a href="tel:16106" class="hotline-pill">☎ ${state.lang === "bn" ? "জরুরি উদ্ধার: ১৬১০৬ · পুলিশ ৯৯৯" : "Urgent Rescue: 16106 · Police 999"}</a>
              <button type="submit" class="btn btn-crimson">${c.submitBtn}</button>
            </div>
          </form>
          ${recentHtml}
        </section>
      `;
    }

    // Wire preview rendering & file upload events
    const previewsEl = container.querySelector("[data-aw-previews]");
    const fileInput = container.querySelector("[data-aw-file-input]");
    const dropzone = container.querySelector("[data-aw-dropzone]");
    const fileErrEl = container.querySelector("[data-aw-file-err]");

    function renderFilePreviews() {
      if (!previewsEl) return;
      previewsEl.innerHTML = awState.files.map((item) => `
        <div class="aw-preview-card">
          ${item.isVideo
            ? `<video class="aw-preview-media" src="${item.url}" controls muted playsinline preload="metadata"></video>`
            : `<img class="aw-preview-media" src="${item.url}" alt="${escapeHtml(item.name)}" />`}
          <button type="button" class="aw-remove-file" data-aw-remove="${item.id}" aria-label="${c.removeFile}">✕</button>
          <div class="aw-preview-meta">
            <span class="aw-preview-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</span>
            <span class="aw-preview-size">${item.sizeLabel}</span>
          </div>
        </div>
      `).join("");

      previewsEl.querySelectorAll("[data-aw-remove]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-aw-remove");
          const idx = awState.files.findIndex((f) => f.id === id);
          if (idx >= 0) {
            URL.revokeObjectURL(awState.files[idx].url);
            awState.files.splice(idx, 1);
            renderFilePreviews();
          }
        });
      });
    }

    function addFiles(fileList) {
      if (!fileList || !fileList.length) return;
      let rejected = false;
      Array.from(fileList).forEach((file) => {
        const isVideo = file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v|avi)$/i.test(file.name);
        const isImage = file.type.startsWith("image/") || /\.(jpe?g|png|webp|gif)$/i.test(file.name);
        if (!isVideo && !isImage) {
          rejected = true;
          return;
        }
        awState.files.push({
          id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          file,
          url: URL.createObjectURL(file),
          isVideo,
          name: file.name,
          sizeLabel: formatBytes(file.size)
        });
      });
      if (fileErrEl) {
        fileErrEl.textContent = rejected ? c.uploadInvalid : "";
        fileErrEl.classList.toggle("show", rejected);
      }
      renderFilePreviews();
    }

    renderFilePreviews();

    if (fileInput) {
      fileInput.addEventListener("change", () => {
        addFiles(fileInput.files);
        fileInput.value = "";
      });
    }
    if (dropzone) {
      ["dragenter", "dragover"].forEach((ev) => {
        dropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          dropzone.classList.add("drag-over");
        });
      });
      ["dragleave", "drop"].forEach((ev) => {
        dropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          dropzone.classList.remove("drag-over");
        });
      });
      dropzone.addEventListener("drop", (e) => {
        if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
      });
    }

    // Form submit
    const form = container.querySelector("[data-aw-form]");
    const anonCheckbox = container.querySelector("[data-aw-anon]");
    const contactFields = container.querySelector("[data-aw-contact-fields]");
    if (anonCheckbox && contactFields) {
      const syncAnon = () => {
        contactFields.style.display = anonCheckbox.checked ? "none" : "grid";
      };
      syncAnon();
      anonCheckbox.addEventListener("change", syncAnon);
    }
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const animalEl = form.querySelector(`input[name="aw_animal_${inModal ? "m" : "p"}"]:checked`);
        const incidentEl = form.querySelector("[data-aw-incident]");
        const urgencyEl = form.querySelector("[data-aw-urgency]");
        const zoneEl = form.querySelector("[data-aw-zone]");
        const locEl = form.querySelector("[data-aw-location]");
        const descEl = form.querySelector("[data-aw-desc]");
        const anonEl = form.querySelector("[data-aw-anon]");
        const errEl = form.querySelector("[data-aw-err]");

        const location = (locEl ? locEl.value : "").trim();
        const desc = (descEl ? descEl.value : "").trim();
        if (!location || !desc) {
          if (errEl) {
            errEl.textContent = c.errRequired;
            errEl.classList.add("show");
          }
          if (!location && locEl) locEl.focus();
          else if (descEl) descEl.focus();
          return;
        }
        if (errEl) errEl.classList.remove("show");

        const randomNum = Math.floor(10000 + Math.random() * 89999);
        const report = {
          id: `DNCC-AW-2026-${randomNum}`,
          animal: animalEl ? animalEl.value : "dog",
          incident: incidentEl ? incidentEl.value : "abuse_beating",
          urgency: urgencyEl ? urgencyEl.value : "urgent",
          zoneId: zoneEl ? zoneEl.value : "1",
          location,
          desc,
          anonymous: anonEl ? anonEl.checked : true,
          evidenceCount: awState.files.length,
          evidenceNames: awState.files.map((f) => f.name),
          createdAt: new Date().toISOString()
        };

        saveAwReport(report);
        awState.lastReceipt = report;
        // Clear uploaded files after submission
        awState.files.forEach((f) => URL.revokeObjectURL(f.url));
        awState.files = [];
        renderAnimalComplaintBox(container, opts);
      });
    }

    // Receipt & recent buttons
    container.querySelectorAll("[data-aw-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-aw-copy");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).catch(() => {});
        }
        btn.textContent = c.copiedBtn;
      });
    });

    container.querySelectorAll("[data-aw-reset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        awState.lastReceipt = null;
        renderAnimalComplaintBox(container, opts);
      });
    });

    container.querySelectorAll("[data-track-aw-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const trackId = btn.getAttribute("data-track-aw-id");
        const trInput = document.getElementById("tracker-input");
        const trForm = document.getElementById("tracker-form");
        if (trInput && trForm) {
          trInput.value = trackId;
          trForm.dispatchEvent(new Event("submit", { cancelable: true }));
          trInput.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          window.location.href = `services.html?track=${encodeURIComponent(trackId)}#animal-welfare`;
        }
      });
    });
  }

  function renderTrackerStatus(code) {
    const trOut = document.getElementById("tracker-output");
    if (!trOut) return;
    const cleanCode = (code || "DNCC-2026-84921").trim().toUpperCase();
    const isAnimal = cleanCode.startsWith("DNCC-AW-");

    if (isAnimal) {
      const saved = getSavedAwReports().find((r) => r.id.toUpperCase() === cleanCode);
      const zoneObj = saved
        ? (DATA.zones.find((z) => String(z.id) === String(saved.zoneId)) || DATA.zones[0])
        : DATA.zones[2];
      const zoneName = state.lang === "bn" ? zoneObj.bn : zoneObj.en;
      const evLabel = saved && saved.evidenceCount > 0
        ? (state.lang === "bn" ? `${saved.evidenceCount}টি ভিডিও/ছবি প্রমাণ সংযুক্ত` : `${saved.evidenceCount} Video/Photo Evidence Verified`)
        : (state.lang === "bn" ? "ভেটেরিনারি ও প্রাণী কল্যাণ সেল" : "Veterinary & Animal Welfare Cell");

      trOut.innerHTML = `
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <strong>🐾 ${escapeHtml(cleanCode)}</strong>
          <span style="color:#fde68a">${zoneName} · ${evLabel}</span>
        </div>
        <div class="tracker-steps">
          <div class="t-step done">${state.lang === "bn" ? "১. অভিযোগ গৃহীত ✓" : "1. Report Logged ✓"}</div>
          <div class="t-step current">${state.lang === "bn" ? "২. প্রমাণ যাচাই" : "2. Evidence Review"}</div>
          <div class="t-step">${state.lang === "bn" ? "৩. রেসকিউ ও ব্যবস্থা" : "3. Rescue / Legal"}</div>
          <div class="t-step">${state.lang === "bn" ? "৪. নিষ্পত্তি" : "4. Resolved"}</div>
        </div>
      `;
      return;
    }

    trOut.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <strong>${escapeHtml(cleanCode)}</strong>
        <span style="color:#a7f3d0">${state.lang === "bn" ? "অঞ্চল-১ (উত্তরা) · ফি পরিশোধ অপেক্ষমাণ" : "Zone 1 (Uttara) · Awaiting Digital Payment"}</span>
      </div>
      <div class="tracker-steps">
        <div class="t-step done">${state.lang === "bn" ? "১. গৃহীত ✓" : "1. Received ✓"}</div>
        <div class="t-step done">${state.lang === "bn" ? "২. যাচাই ✓" : "2. Verified ✓"}</div>
        <div class="t-step current">${state.lang === "bn" ? "৩. ফি পরিশোধ" : "3. Fee Payment"}</div>
        <div class="t-step">${state.lang === "bn" ? "৪. কিউআর সনদ" : "4. QR Receipt"}</div>
      </div>
    `;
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
    if (trForm && trInput) {
      if (!trForm.dataset.bound) {
        trForm.dataset.bound = "1";
        trForm.addEventListener("submit", (e) => {
          e.preventDefault();
          renderTrackerStatus(trInput.value);
        });
      }
      const params = new URLSearchParams(window.location.search);
      const trackParam = params.get("track");
      if (trackParam && !trInput.dataset.paramApplied) {
        trInput.dataset.paramApplied = "1";
        trInput.value = trackParam;
      }
      renderTrackerStatus(trInput.value);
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
    const awModal = document.getElementById("animal-welfare-modal");
    const awModalBody = document.getElementById("animal-welfare-modal-body");
    if (awModal && awModalBody && awModal.classList.contains("open")) {
      renderAnimalComplaintBox(awModalBody, { inModal: true });
    }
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

    // Stray Animal Welfare Designated Complaint Box Modal (Homepage)
    const awModal = document.getElementById("animal-welfare-modal");
    const awModalBody = document.getElementById("animal-welfare-modal-body");
    const closeAw = document.getElementById("btn-close-animal-modal");
    if (awModal && awModalBody) {
      document.querySelectorAll("[data-open-animal-modal]").forEach((btn) => {
        btn.addEventListener("click", () => {
          awModal.classList.add("open");
          renderAnimalComplaintBox(awModalBody, { inModal: true });
        });
      });
      if (closeAw) {
        closeAw.addEventListener("click", () => awModal.classList.remove("open"));
      }
      awModal.addEventListener("click", (e) => {
        if (e.target === awModal) awModal.classList.remove("open");
      });
    }

    // Close open modals on Escape key (WCAG keyboard support)
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (modalHl) modalHl.classList.remove("open");
        if (awModal) awModal.classList.remove("open");
      }
    });

    // Keep services.html tabs in sync with hash navigation
    window.addEventListener("hashchange", () => {
      const h = (window.location.hash || "").replace("#", "");
      if (DATA.innerCategories[h]) {
        state.innerCat = h;
        renderInnerHub();
      }
    });
  });
})();

/* ==========================================================================
   DNCC Redesign — Interactive Prototype Controller (WCAG, i18n, Search, Hub)
   ========================================================================== */

(function () {
  const DATA = window.DNCC_DATA;
  function safeLang(v) {
    return v === "en" ? "en" : "bn";
  }

  function safeFontScale(v) {
    const n = parseFloat(v || "1");
    if (!Number.isFinite(n)) return 1;
    return Math.min(1.24, Math.max(0.88, n));
  }

  function sanitizeHref(raw) {
    const url = String(raw || "").trim();
    if (!url) return "#";
    if (url.startsWith("#")) return url;
    if (/^tel:[+0-9-]{3,20}$/i.test(url)) return url;
    if (/^https:\/\/[a-z0-9.-]+(\/[^\s"'<>]*)?$/i.test(url)) return url;
    if (/^(index|services|login|app|showcase)\.html([?#][^\s"'<>]*)?$/i.test(url)) return url;
    return "#";
  }

  function sanitizeQueryParam(raw, maxLen) {
    return String(raw || "")
      .replace(/[\u0000-\u001F\u007F]/g, "")
      .trim()
      .slice(0, maxLen || 120);
  }

  function secureRandomDigits(min, max) {
    const span = max - min + 1;
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return min + (arr[0] % span);
    }
    return Math.floor(min + Math.random() * span);
  }

  const state = {
    lang: safeLang(localStorage.getItem("dncc_lang")),
    fontScale: safeFontScale(localStorage.getItem("dncc_font_scale")),
    highContrast: localStorage.getItem("dncc_hc") === "1",
    readingGuide: false,
    noticeTab: "all",
    noticeQuery: "",
    slaQuery: "",
    zoneAreaQuery: "",
    roadWorkSeverity: "all",
    roadWorkZone: localStorage.getItem("dncc_my_area") || "all",
    roadWorkQuery: "",
    roadWorkView: "compact",
    roadWorkExpanded: false,
    myAreaZone: localStorage.getItem("dncc_my_area") || "all",
    govTab: "leaders",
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
      const parsed = JSON.parse(localStorage.getItem("dncc_aw_reports") || "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((r) => r && typeof r === "object" && typeof r.id === "string" && /^DNCC-AW-\d{4}-\d{5}$/.test(r.id))
        .slice(0, 10)
        .map((r) => ({
          id: r.id,
          zoneId: String(r.zoneId || "1").replace(/[^0-9]/g, "") || "1",
          location: sanitizeQueryParam(r.location, 160),
          anonymous: Boolean(r.anonymous),
          evidenceCount: Math.max(0, Math.min(5, parseInt(r.evidenceCount, 10) || 0)),
          evidenceNames: Array.isArray(r.evidenceNames) ? r.evidenceNames.slice(0, 5).map((n) => sanitizeQueryParam(n, 80)) : [],
          createdAt: typeof r.createdAt === "string" ? r.createdAt : ""
        }));
    } catch {
      return [];
    }
  }

  function saveAwReport(report) {
    // Store minimal non-PII summary locally (never store reporter name/phone)
    const minimal = {
      id: report.id,
      zoneId: report.zoneId,
      location: sanitizeQueryParam(report.location, 160),
      anonymous: Boolean(report.anonymous),
      evidenceCount: report.evidenceCount,
      evidenceNames: (report.evidenceNames || []).slice(0, 5).map((n) => sanitizeQueryParam(n, 80)),
      createdAt: report.createdAt
    };
    const existing = getSavedAwReports();
    existing.unshift(minimal);
    try {
      localStorage.setItem("dncc_aw_reports", JSON.stringify(existing.slice(0, 10)));
    } catch {
      // Ignore storage quota errors
    }
  }

  function wipeAllLocalPrivacyData() {
    try {
      localStorage.removeItem("dncc_aw_reports");
      localStorage.removeItem(RECENT_SEARCH_KEY);
    } catch {}
    awState.lastReceipt = null;
    awState.files.forEach((f) => URL.revokeObjectURL(f.url));
    awState.files = [];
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
        title: "Stray Animal Abused Complaint Box",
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
        receiptTitle: "Stray Animal Abused Complaint Received",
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
        recentTitle: "Your Recent Stray Animal Abused Complaints (This Device)",
        trackShort: "Track",
        removeFile: "Remove file"
      };
    }
    return {
      kicker: "ডিএনসিসি ভেটেরিনারি ও প্রাণী কল্যাণ সেল · প্রাণী কল্যাণ আইন, ২০১৯ (ধারা ৬ ও ৭)",
      title: "পথপ্রাণী নির্যাতন অভিযোগ বক্স",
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
      receiptTitle: "পথপ্রাণী নির্যাতন অভিযোগ সফলভাবে গৃহীত হয়েছে",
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
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      el.setAttribute("title", t(el.getAttribute("data-i18n-title")));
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

  /* ================= UNIFIED DHAKA SEARCH ENGINE HELPERS ================= */
  const BN_DIGITS = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };
  const RECENT_SEARCH_KEY = "dncc_recent_searches";
  const activeSearchRefreshers = [];

  function bnToEnDigits(str) {
    return String(str || "").replace(/[০-৯]/g, (d) => BN_DIGITS[d] || d);
  }

  function normalizeSearchText(str) {
    return bnToEnDigits(str)
      .toLowerCase()
      .replace(/[.,/#!$%^&*;:{}=_`~()'"?।–—-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isWithinEditDistance1(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      edits++;
      if (edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
    if (i < a.length || j < b.length) edits++;
    return edits <= 1;
  }

  function getQueryTokenGroups(rawQuery) {
    const norm = normalizeSearchText(rawQuery);
    if (!norm) return [];
    const syn = DATA.synonyms || {};
    return norm.split(" ").filter(Boolean).map((tok) => {
      const variants = new Set([tok]);
      if (syn[tok]) syn[tok].forEach((v) => variants.add(normalizeSearchText(v)));
      Object.keys(syn).forEach((k) => {
        if (tok.length >= 4 && (k.startsWith(tok) || isWithinEditDistance1(tok, k))) {
          variants.add(k);
          syn[k].forEach((v) => variants.add(normalizeSearchText(v)));
        }
      });
      return Array.from(variants).filter(Boolean);
    });
  }

  function scoreSearchEntry(entry, rawQuery, tokenGroups) {
    const normQ = normalizeSearchText(rawQuery);
    if (!normQ) return 0;
    const hay = entry._hay;
    const titleHay = entry._titleHay;
    const words = entry._words;
    let score = 0;

    if (titleHay.includes(normQ)) score += 90;
    else if (hay.includes(normQ)) score += 45;

    let matchedGroups = 0;
    for (const group of tokenGroups) {
      let bestGroupScore = 0;
      for (const variant of group) {
        if (titleHay.includes(variant)) {
          bestGroupScore = Math.max(bestGroupScore, 36);
        } else if (hay.includes(variant)) {
          bestGroupScore = Math.max(bestGroupScore, 20);
        } else if (variant.length >= 4) {
          for (let w = 0; w < words.length; w++) {
            const word = words[w];
            if (word.length >= 4 && (word.startsWith(variant) || isWithinEditDistance1(variant, word))) {
              bestGroupScore = Math.max(bestGroupScore, 14);
              break;
            }
          }
        }
      }
      if (bestGroupScore > 0) {
        matchedGroups++;
        score += bestGroupScore;
      }
    }

    if (matchedGroups === 0) return 0;
    if (matchedGroups === tokenGroups.length) score += 25;
    else if (tokenGroups.length > 1 && matchedGroups < Math.ceil(tokenGroups.length * 0.6)) return 0;
    return score + (entry.boost || 0);
  }

  function highlightText(text, rawQuery) {
    const safe = escapeHtml(text || "");
    const tokens = normalizeSearchText(sanitizeQueryParam(rawQuery, 100)).split(" ").filter((t) => t.length >= 2).slice(0, 6);
    if (!tokens.length) return safe;
    const escaped = tokens.map((tok) => tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    try {
      const re = new RegExp(`(${escaped.join("|")})`, "gi");
      return safe.replace(re, '<mark class="search-hl">$1</mark>');
    } catch {
      return safe;
    }
  }

  function getRecentSearches() {
    try {
      const parsed = JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item) => typeof item === "string")
        .map((item) => sanitizeQueryParam(item, 80))
        .filter(Boolean)
        .slice(0, 5);
    } catch {
      return [];
    }
  }

  function saveRecentSearch(q) {
    const clean = String(q || "").trim();
    if (clean.length < 2) return;
    const list = getRecentSearches().filter((item) => item.toLowerCase() !== clean.toLowerCase());
    list.unshift(clean);
    try {
      localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(list.slice(0, 5)));
    } catch {}
  }

  function clearRecentSearches() {
    try { localStorage.removeItem(RECENT_SEARCH_KEY); } catch {}
  }

  function detectTrackingQuery(rawQuery) {
    const norm = bnToEnDigits(String(rawQuery || "").trim()).toUpperCase();
    const m = norm.match(/^DNCC-(?:AW-)?\d{4}-\d{3,6}$/);
    return m ? m[0] : null;
  }

  function detectDsccArea(rawQuery) {
    const norm = normalizeSearchText(rawQuery);
    if (!norm || norm.length < 3 || !DATA.dsccAreas) return null;
    const tokens = norm.split(" ").filter((t) => t.length >= 3);
    for (const area of DATA.dsccAreas) {
      const hay = normalizeSearchText(`${area.bn} ${area.en} ${area.aliases}`);
      if (hay.includes(norm)) return area;
      const hayWords = hay.split(" ");
      for (const tok of tokens) {
        if (tok.length >= 4 && hayWords.some((w) => w === tok || (w.length >= 5 && isWithinEditDistance1(tok, w)))) {
          return area;
        }
      }
    }
    return null;
  }

  let cachedUnifiedIndex = null;

  function buildUnifiedIndex() {
    if (cachedUnifiedIndex) return cachedUnifiedIndex;
    const items = [];
    const pushItem = (item) => {
      const titleHay = normalizeSearchText(`${item.title.bn} ${item.title.en}`);
      const hay = normalizeSearchText(`${item.title.bn} ${item.title.en} ${item.sub.bn} ${item.sub.en} ${item.keywords || ""}`);
      items.push({
        ...item,
        _titleHay: titleHay,
        _hay: hay,
        _words: Array.from(new Set(hay.split(" ").filter(Boolean)))
      });
    };

    // 1. Core Services + Animal Welfare Complaint Box
    DATA.services.forEach((s) => {
      pushItem({
        id: `srv-${s.id}`,
        domain: "service",
        title: s.title,
        sub: { bn: `${s.desc.bn} · ${s.sla.bn}`, en: `${s.desc.en} · ${s.sla.en}` },
        badge: s.status,
        badgeClass: s.statusClass || "status-online",
        href: s.href,
        cat: s.cat,
        keywords: `${s.id} ${s.cat} ${s.sla.bn} ${s.sla.en}`,
        boost: 10
      });
    });

    pushItem({
      id: "srv-animal-welfare-box",
      domain: "service",
      title: {
        bn: "পথপ্রাণী নির্যাতন অভিযোগ বক্স (ভিডিও আপলোড)",
        en: "Stray Animal Abused Complaint Box (Video Upload)"
      },
      sub: {
        bn: "পথকুকুর, বিড়াল বা সড়কের প্রাণী মারধর/নির্যাতনের গোপন অভিযোগ ও ভিডিও প্রমাণ আপলোড (২–৬ ঘণ্টা)।",
        en: "Report beating, hitting, or cruelty against stray dogs/cats with confidential video/photo upload (2–6 hrs)."
      },
      badge: { bn: "অভিযোগ বক্স", en: "Complaint Box" },
      badgeClass: "status-alert",
      href: "services.html#animal-welfare",
      action: "open-animal",
      keywords: "kukur biral dog cat stray animal abuse abused complaint box cruelty beating video upload কুকুর বিড়াল পথপ্রাণী নির্যাতন অভিযোগ বক্স",
      boost: 12
    });

    // 2. Sub-Services, Citizen Charter SLAs & Required Documents across all 5 inner categories
    Object.keys(DATA.innerCategories).forEach((catKey) => {
      const catObj = DATA.innerCategories[catKey];
      catObj.cards.forEach((c, idx) => {
        pushItem({
          id: `sub-${catKey}-${idx}`,
          domain: "service",
          title: c.title,
          sub: c.desc,
          badge: c.badge,
          badgeClass: "status-online",
          href: `services.html#${catKey}`,
          innerCat: catKey,
          keywords: `${catKey} ${c.cta.bn} ${c.cta.en}`,
          boost: 6
        });
      });

      catObj.sla.forEach((r, idx) => {
        pushItem({
          id: `sla-${catKey}-${idx}`,
          domain: "charter",
          title: { bn: r.sBn, en: r.sEn },
          sub: {
            bn: `ফি: ${r.feeBn} · সময়সীমা: ${r.timeBn} · ${r.offBn}`,
            en: `Fee: ${r.feeEn} · SLA: ${r.timeEn} · ${r.offEn}`
          },
          badge: { bn: "ফি ও সময়সীমা", en: "Fee & SLA" },
          badgeClass: "status-info",
          href: `services.html#${catKey}`,
          innerCat: catKey,
          keywords: `fee sla charter ${r.feeBn} ${r.feeEn} ${r.timeBn} ${r.timeEn} ${r.offBn} ${r.offEn} ফি সময়সীমা চার্টার`,
          boost: 4
        });
      });

      catObj.docs.forEach((d, idx) => {
        pushItem({
          id: `doc-${catKey}-${idx}`,
          domain: "charter",
          title: d,
          sub: {
            bn: `প্রয়োজনীয় কাগজপত্র · বিভাগ: ${catKey}`,
            en: `Required Document · Category: ${catKey}`
          },
          badge: { bn: "কাগজপত্র", en: "Document" },
          badgeClass: "status-amber",
          href: `services.html#${catKey}`,
          innerCat: catKey,
          keywords: `document paper kagoj nid deed khatian certificate দলিল কাগজপত্র এনআইডি ${catKey}`
        });
      });
    });

    // 3. DNCC Zones 1–10 & Neighborhoods (54 Wards)
    DATA.zones.forEach((z) => {
      pushItem({
        id: `zone-${z.id}`,
        domain: "zone",
        title: { bn: `${z.bn} (${z.wards})`, en: `${z.en} (${z.wardsEn})` },
        sub: { bn: `${z.office} · ফোন: ${z.phone}`, en: `${z.officeEn} · Phone: ${z.phone}` },
        badge: { bn: `অঞ্চল-${z.id}`, en: `Zone ${z.id}` },
        badgeClass: "status-online",
        href: `index.html?zone=${z.id}#zones`,
        zoneId: z.id,
        phone: z.phone,
        keywords: `zone ${z.id} অঞ্চল ${z.id} ${z.wards} ${z.wardsEn} ${z.office} ${z.officeEn} ${z.phone}`,
        boost: 8
      });
    });

    (DATA.neighborhoods || []).forEach((n, idx) => {
      const z = DATA.zones.find((item) => item.id === n.zoneId) || DATA.zones[0];
      pushItem({
        id: `area-${idx}`,
        domain: "zone",
        title: { bn: `${n.bn} → ${z.bn} (${n.wardBn})`, en: `${n.en} → ${z.en} (${n.wardEn})` },
        sub: { bn: `আঞ্চলিক কার্যালয়: ${z.office} · ফোন: ${z.phone}`, en: `Regional Office: ${z.officeEn} · Phone: ${z.phone}` },
        badge: { bn: n.wardBn, en: n.wardEn },
        badgeClass: "status-online",
        href: `index.html?zone=${z.id}#zones`,
        zoneId: z.id,
        phone: z.phone,
        keywords: `${n.aliases} ${n.wardBn} ${n.wardEn} ${z.bn} ${z.en} area elaka ward`,
        boost: 14
      });
    });

    // 4. All 23 National & Municipal Hotlines
    DATA.hotlines.forEach((h) => {
      pushItem({
        id: `hl-${h.num}`,
        domain: "hotline",
        title: { bn: `${h.bn} — ${h.bnNum}`, en: `${h.en} — ${h.num}` },
        sub: { bn: `২৪/৭ জরুরি কল করুন: ${h.bnNum} (${h.num})`, en: `Tap to call 24/7 emergency helpline: ${h.num}` },
        badge: { bn: `কল ${h.bnNum}`, en: `Call ${h.num}` },
        badgeClass: h.primary ? "status-alert" : "status-info",
        href: `tel:${h.num}`,
        isTel: true,
        keywords: `hotline call emergency phone number ${h.num} ${h.bnNum} হটলাইন নম্বর জরুরি কল`,
        boost: h.primary ? 15 : 7
      });
    });

    // 5. Civic Facilities (Dengue Clinics, Fogging, Graveyards, Halls, Cooling Points, Vet)
    (DATA.facilities || []).forEach((f) => {
      pushItem({
        id: f.id,
        domain: "facility",
        title: f.title,
        sub: f.desc,
        badge: f.badge,
        badgeClass: "status-amber",
        href: f.href,
        zoneId: f.zoneId,
        keywords: f.keywords,
        boost: 8
      });
    });

    // 6. Notices, e-GP Tenders, Office Orders & News
    DATA.notices.forEach((n, idx) => {
      pushItem({
        id: `notice-${idx}`,
        domain: "notice",
        title: n.title,
        sub: { bn: `${n.day.bn} ${n.month.bn} · ${n.tag.bn} · PDF ডাউনলোড`, en: `${n.day.en} ${n.month.en} · ${n.tag.en} · PDF Download` },
        badge: n.tag,
        badgeClass: n.tagClass || "status-info",
        href: "index.html#notices",
        noticeCat: n.cat,
        keywords: `notice tender order news pdf ${n.cat} ${n.tag.bn} ${n.tag.en} নোটিশ দরপত্র আদেশ`,
        boost: 5
      });
    });

    // 7. FAQs & Tax Estimator
    DATA.faqs.forEach((f, idx) => {
      pushItem({
        id: `faq-${idx}`,
        domain: "charter",
        title: { bn: f.qBn, en: f.qEn },
        sub: { bn: f.aBn, en: f.aEn },
        badge: { bn: "সাধারণ জিজ্ঞাসা", en: "FAQ" },
        badgeClass: "status-info",
        href: "services.html#tax",
        scrollTarget: "faq-list",
        keywords: `faq question answer prosno uttor প্রশ্ন উত্তর ${f.aBn} ${f.aEn}`
      });
    });

    pushItem({
      id: "tool-tax-estimator",
      domain: "charter",
      title: { bn: "হোল্ডিং ট্যাক্স ও ১০% রিবেট ক্যালকুলেটর", en: "Holding Tax & 10% Early Rebate Calculator" },
      sub: { bn: "বার্ষিক মূল্যায়ন অনুযায়ী আবাসিক (১২%) ও বাণিজ্যিক (১৪%) কর ও ১০% ছাড় তাৎক্ষণিক হিসাব করুন।", en: "Calculate residential (12%) & commercial (14%) holding tax with 10% early-payment rebate." },
      badge: { bn: "ক্যালকুলেটর", en: "Calculator" },
      badgeClass: "status-online",
      href: "services.html#tax",
      scrollTarget: "est-val-input",
      keywords: "calculator estimate tax rebate 10% residential commercial হিসাব ক্যালকুলেটর রিবেট ছাড়",
      boost: 9
    });

    // 8. Governance, RTI, Budget & Acts
    [
      { bn: "সিটিজেন চার্টার ও সেবা প্রতিশ্রুতি (SLA)", en: "Citizen Charter & Service Delivery SLA", href: "index.html#governance", kw: "citizen charter sla সিটিজেন চার্টার" },
      { bn: "বার্ষিক বাজেট ২০২৬–২৭ ও SGI কৌশলপত্র ২০৩০", en: "Annual Municipal Budget 2026–27 & SGI 2030 Plan", href: "index.html#governance", kw: "budget sgi 2030 project বাজেট প্রকল্প" },
      { bn: "তথ্য অধিকার (RTI Desk) ও জাতীয় শুদ্ধাচার কৌশল", en: "Right to Information (RTI Desk) & National Integrity", href: "index.html#governance", kw: "rti integrity nis তথ্য অধিকার শুদ্ধাচার" },
      { bn: "স্থানীয় সরকার (সিটি কর্পোরেশন) আইন ২০০৯ ও কর তফসিল ২০১৬", en: "Local Government (City Corp.) Act 2009 & Ideal Tax Schedule 2016", href: "index.html#governance", kw: "law act 2009 tax schedule 2016 apa আইন তফসিল" }
    ].forEach((g, idx) => {
      pushItem({
        id: `gov-${idx}`,
        domain: "charter",
        title: { bn: g.bn, en: g.en },
        sub: { bn: "প্রশাসন, স্বচ্ছতা ও আইনগত তথ্য (Section 05)", en: "Governance, Accountability & Legal Records (Section 05)" },
        badge: { bn: "প্রশাসন", en: "Governance" },
        badgeClass: "status-info",
        href: g.href,
        keywords: g.kw
      });
    });

    // 9. Official 8-Box Portal Directory (Images 5–7)
    (DATA.directoryBoxes || []).forEach((box) => {
      box.items.forEach((it, idx) => {
        const isExt = /^https:\/\//i.test(it.href);
        pushItem({
          id: `${box.id}-${idx}`,
          domain: "charter",
          title: { bn: `${box.title.bn} — ${it.bn}`, en: `${box.title.en} — ${it.en}` },
          sub: { bn: `অফিশিয়াল ডিরেক্টরি · ${box.title.bn}`, en: `Official Portal Directory · ${box.title.en}` },
          badge: box.title,
          badgeClass: "status-info",
          href: isExt ? it.href : (it.href.startsWith("#") ? `index.html${it.href}` : it.href),
          keywords: `${box.title.bn} ${box.title.en} ${it.bn} ${it.en} directory organogram anik appellate quotation recruitment purity integrity rti form`,
          boost: 7
        });
      });
    });

    // 10. Official Leadership Directory (Images 5–8)
    (DATA.leaders || []).forEach((l) => {
      pushItem({
        id: `leader-${l.id || l.initials}`,
        domain: "charter",
        title: { bn: `${l.role.bn} — ${l.name.bn}`, en: `${l.role.en} — ${l.name.en}` },
        sub: l.details || l.org,
        badge: l.role,
        badgeClass: "status-online",
        href: "index.html#governance",
        keywords: `${l.name.bn} ${l.name.en} ${l.role.bn} ${l.role.en} ${l.org.bn} ${l.org.en} prime minister state administrator leadership`,
        boost: 10
      });
    });

    // 11. Sidebar Portals: Webmail, myGov, BKKB, Innovation Corner, Investment Education, National Anthem (Images 1–4)
    const sb = DATA.sidebarData || {};
    [
      ...(sb.internalServices || []).map((x) => ({ ...x, tagBn: "অভ্যন্তরীণ ই-সেবা", tagEn: "Internal e-Service", kw: "webmail email erevenue internal" })),
      ...(sb.centralServices || []).map((x) => ({ ...x, tagBn: "কেন্দ্রীয় ই-সেবা", tagEn: "Central e-Service", kw: "mygov central digital" })),
      ...(sb.importantLinks || []).map((x) => ({ ...x, tagBn: "গুরুত্বপূর্ণ লিংক", tagEn: "Important Link", kw: "bkkb welfare board new website egp" })),
      ...(sb.innovationCorner || []).map((x) => ({ ...x, tagBn: "ইনোভেশন কর্নার", tagEn: "Innovation Corner", kw: "innovation team action plan projects circular" })),
      ...(sb.investmentEducation || []).map((x) => ({ ...x, tagBn: "বিনিয়োগ শিক্ষা", tagEn: "Investment Education", kw: "investment education bsec youtube financial" }))
    ].forEach((s, idx) => {
      pushItem({
        id: `sb-${idx}`,
        domain: "service",
        title: { bn: s.bn, en: s.en },
        sub: { bn: `${s.tagBn} · ঢাকা উত্তর সিটি কর্পোরেশন`, en: `${s.tagEn} · Dhaka North City Corporation` },
        badge: { bn: s.tagBn, en: s.tagEn },
        badgeClass: "status-online",
        href: s.href && s.href.startsWith("#") ? `index.html${s.href}` : (s.href || "index.html#governance"),
        keywords: `${s.kw} ${s.bn} ${s.en}`,
        boost: 6
      });
    });

    if (sb.nationalAnthem) {
      pushItem({
        id: "sb-anthem",
        domain: "facility",
        title: { bn: sb.nationalAnthem.titleBn, en: sb.nationalAnthem.titleEn },
        sub: { bn: "বাংলাদেশের জাতীয় সংগীত (৩:০০ অডিও ও গানের কথা)", en: "National Anthem of Bangladesh (3:00 Audio Player & Lyrics)" },
        badge: { bn: "জাতীয় সংগীত", en: "National Anthem" },
        badgeClass: "status-online",
        href: "index.html#governance",
        keywords: "national anthem amar shonar bangla song audio জাতীয় সংগীত আমার সোনার বাংলা",
        boost: 6
      });
    }

    // 12. Victory Day 'Bangladesh Beyond 55' & Field Gallery Campaigns (Images 3 & 4)
    if (DATA.victoryCampaign) {
      const vc = DATA.victoryCampaign;
      pushItem({
        id: "camp-beyond-55",
        domain: "notice",
        title: { bn: vc.titleBn, en: vc.titleEn },
        sub: { bn: vc.descBn, en: vc.descEn },
        badge: { bn: "বিজয় দিবস", en: "Victory Day" },
        badgeClass: "status-alert",
        href: "index.html#victory-campaign",
        keywords: "bangladesh beyond 55 victory day tvc muktijoddha azad liberation war july women power religious harmony মুক্তিযুদ্ধ মুক্তিযোদ্ধা আজাদ",
        boost: 9
      });
    }

    (DATA.galleryItems || []).forEach((g) => {
      pushItem({
        id: g.id,
        domain: "facility",
        title: g.title,
        sub: g.desc,
        badge: g.tag,
        badgeClass: "status-amber",
        href: "index.html#gallery",
        keywords: `gallery photo cleanliness campaign uttara zone 1 clean week ${g.title.bn} ${g.title.en}`,
        boost: 5
      });
    });

    // 13. Official DNCC Administrative Map & Nagar Bhaban Location (Images 2 & 3)
    if (DATA.adminMap) {
      const am = DATA.adminMap;
      pushItem({
        id: "dncc-admin-map",
        domain: "zone",
        title: { bn: `ডিএনসিসি প্রশাসনিক মানচিত্র (${am.areaSqKmBn} · ১০ অঞ্চল · ৫৪ ওয়ার্ড)`, en: `DNCC Administrative Map (${am.areaSqKm} · 10 Zones · 54 Wards)` },
        sub: { bn: `স্কেল ${am.scale} · সীমানা: গাজীপুর, সাভার, রূপগঞ্জ/নারায়ণগঞ্জ ও ঢাকা দক্ষিণ (DSCC)`, en: `Scale ${am.scale} · Borders: Gazipur, Savar, Rupganj/Narayanganj & Dhaka South (DSCC)` },
        badge: { bn: "মানচিত্র", en: "Admin Map" },
        badgeClass: "status-online",
        href: "index.html#dncc-map",
        keywords: "196.22 sq km administrative map gazipur savar narsingdi rupganj narayanganj nagar bhaban westin gulshan urban planning 2018 মানচিত্র আয়তন গাজীপুর সাভার নারায়ণগঞ্জ",
        boost: 12
      });
    }

    // 14. Active Road Construction & Detour Advisories
    (DATA.roadWorks || []).forEach((rw) => {
      const sevBadge = rw.severity === "closed"
        ? { bn: "বন্ধ · এড়িয়ে চলুন", en: "Closed · Avoid", cls: "status-alert" }
        : rw.severity === "partial"
          ? { bn: "আংশিক বন্ধ · যানজট", en: "Lane Closure", cls: "status-amber" }
          : { bn: "রাতের কাজ", en: "Night Work", cls: "status-info" };
      pushItem({
        id: rw.id,
        domain: "roadwork",
        roadWorkId: rw.id,
        title: rw.road,
        sub: {
          bn: `${rw.delay.bn} · বিকল্প পথ: ${rw.detour.bn}`,
          en: `${rw.delay.en} · Detour: ${rw.detour.en}`
        },
        badge: { bn: sevBadge.bn, en: sevBadge.en },
        badgeClass: sevBadge.cls,
        href: "index.html#road-works",
        keywords: `${rw.keywords || ""} ${rw.corridor.bn} ${rw.corridor.en} ${rw.workType.bn} ${rw.workType.en} ${rw.wardBn} ${rw.wardEn} ${rw.agency.bn} ${rw.agency.en} road construction detour avoid traffic rasta sorok khonon nirman সড়ক নির্মাণ রাস্তা বন্ধ বিকল্প পথ`,
        boost: rw.severity === "closed" ? 14 : 11
      });
    });

    // 15. All 19 Official DNCC Departments & 12 Live DNCC Dashboards / Specialized Services
    (DATA.departments || []).forEach((d) => {
      pushItem({
        id: d.id,
        domain: "charter",
        title: { bn: d.bn, en: d.en },
        sub: { bn: "ঢাকা উত্তর সিটি কর্পোরেশনের অফিশিয়াল বিভাগ (১৯টি বিভাগ)", en: "Official Department of Dhaka North City Corporation (19 Departments)" },
        badge: { bn: "ডিএনসিসি বিভাগ", en: "DNCC Dept." },
        badgeClass: "status-info",
        href: "index.html#governance",
        keywords: `department division office bibhag ${d.bn} ${d.en} বিভাগ দপ্তর অফিস`,
        boost: 5
      });
    });

    (DATA.dnccDashboards || []).forEach((db) => {
      pushItem({
        id: db.id,
        domain: "facility",
        title: { bn: db.bn, en: db.en },
        sub: { bn: `${db.tagBn} · ঢাকা উত্তর সিটি কর্পোরেশন`, en: `${db.tagEn} · Dhaka North City Corporation` },
        badge: { bn: db.tagBn, en: db.tagEn },
        badgeClass: "status-online",
        href: db.href,
        keywords: `${db.kw} ${db.bn} ${db.en}`,
        boost: 9
      });
    });

    cachedUnifiedIndex = items;
    return items;
  }

  function ensureNoticeModal() {
    let modal = document.getElementById("notice-preview-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "notice-preview-modal";
      modal.className = "modal-backdrop";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-labelledby", "notice-modal-title");
      modal.innerHTML = `
        <div class="modal-dialog" style="max-width:580px">
          <div class="modal-header">
            <h3 id="notice-modal-title" style="margin:0">Notice Preview</h3>
            <button type="button" id="btn-close-notice-modal" class="modal-close" aria-label="Close">✕</button>
          </div>
          <div id="notice-modal-body"></div>
        </div>
      `;
      document.body.appendChild(modal);
      const closeBtn = modal.querySelector("#btn-close-notice-modal");
      if (closeBtn) closeBtn.addEventListener("click", () => modal.classList.remove("open"));
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.remove("open");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") modal.classList.remove("open");
      });
    }
    return modal;
  }

  function openNoticeModal(notice) {
    if (!notice) return;
    const modal = ensureNoticeModal();
    const titleEl = modal.querySelector("#notice-modal-title");
    const bodyEl = modal.querySelector("#notice-modal-body");
    if (!titleEl || !bodyEl) return;
    const lang = state.lang;
    titleEl.textContent = lang === "bn" ? "অফিশিয়াল নোটিশ প্রিভিউ" : "Official Notice Preview";
    bodyEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <span class="status-pill ${escapeHtml(notice.tagClass)}">${escapeHtml(notice.tag[lang])}</span>
        <span style="font-size:0.82rem;font-weight:700;color:var(--ink-600)">${escapeHtml(notice.day[lang])} ${escapeHtml(notice.month[lang])}</span>
      </div>
      <h4 style="margin:0 0 10px;font-size:1.08rem;color:var(--ink-900);line-height:1.4">${escapeHtml(notice.title[lang])}</h4>
      <div style="background:var(--surface-subtle);border:1px solid var(--border-subtle);border-radius:10px;padding:14px;font-size:0.88rem;color:var(--ink-700);margin-bottom:16px">
        <strong style="display:block;color:var(--brand-900);margin-bottom:4px">${lang === "bn" ? "ঢাকা উত্তর সিটি কর্পোরেশন (নগর ভবন, গুলশান-২)" : "Dhaka North City Corporation (Nagar Bhaban, Gulshan-2)"}</strong>
        ${lang === "bn"
          ? "সংশ্লিষ্ট সকল নাগরিক, দপ্তর ও ঠিকাদারদের অবগতির জন্য এই বিজ্ঞপ্তি প্রকাশ করা হলো। বিস্তারিত তথ্য বা সত্যায়িত কপির জন্য সংশ্লিষ্ট আঞ্চলিক কার্যালয় অথবা ২৪/৭ হটলাইন ১৬১০৬-এ যোগাযোগ করুন।"
          : "Published for the information of citizens, regional offices, and concerned departments. For certified copies or inquiries, contact your DNCC Regional Office or call the 24/7 hotline 16106."}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary btn-sm" data-notice-print>${lang === "bn" ? "প্রিন্ট / পিডিএফ সংরক্ষণ" : "Print / Save PDF"}</button>
        <a href="services.html" class="btn btn-secondary btn-sm">${lang === "bn" ? "সংশ্লিষ্ট সেবা দেখুন →" : "Related Services →"}</a>
        <a href="tel:16106" class="btn btn-secondary btn-sm">16106</a>
      </div>
    `;
    const printBtn = bodyEl.querySelector("[data-notice-print]");
    if (printBtn) printBtn.addEventListener("click", () => window.print());
    modal.classList.add("open");
  }

  function renderNotices() {
    const list = document.getElementById("notice-list");
    if (!list) return;
    const q = (state.noticeQuery || "").trim();
    const tokenGroups = q ? getQueryTokenGroups(q) : [];

    const filtered = DATA.notices.filter((n) => {
      const tabMatch = state.noticeTab === "all" || n.cat === state.noticeTab;
      if (!tabMatch) return false;
      if (!q) return true;
      const hay = normalizeSearchText(`${n.title.bn} ${n.title.en} ${n.tag.bn} ${n.tag.en} ${n.cat} ${n.day.en} ${n.day.bn}`);
      return tokenGroups.every((grp) => grp.some((v) => hay.includes(v)));
    });

    if (!filtered.length) {
      list.innerHTML = `<div class="search-empty-box">${state.lang === "bn" ? "আপনার অনুসন্ধানে কোনো নোটিশ বা দরপত্র পাওয়া যায়নি। ফিল্টার পরিবর্তন করে দেখুন।" : "No matching notices or tenders found. Try clearing the filter or switching tabs."}</div>`;
    } else {
      list.innerHTML = filtered.map((n, idx) => `
        <article class="notice-row">
          <div class="notice-main">
            <div class="notice-date-box">
              <div class="notice-date-day">${n.day[state.lang]}</div>
              <div class="notice-date-mo">${n.month[state.lang]}</div>
            </div>
            <div>
              <h3 class="notice-title">${q ? highlightText(n.title[state.lang], q) : escapeHtml(n.title[state.lang])}</h3>
              <div class="notice-meta">
                ${n.isNew ? `<span class="notice-new-badge">${state.lang === "bn" ? "নতুন" : "New"}</span>` : ""}
                <span class="status-pill ${n.tagClass}">${n.tag[state.lang]}</span>
              </div>
            </div>
          </div>
          <button type="button" class="pdf-pill" data-notice-preview="${idx}" aria-label="${state.lang === "bn" ? "নোটিশ প্রিভিউ ও পিডিএফ" : "Preview Notice PDF"}">PDF ↓</button>
        </article>
      `).join("");

      list.querySelectorAll("[data-notice-preview]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = parseInt(btn.getAttribute("data-notice-preview"), 10);
          if (filtered[idx]) openNoticeModal(filtered[idx]);
        });
      });
    }

    document.querySelectorAll("[data-notice-tab]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-notice-tab") === state.noticeTab);
    });
  }

  function renderZoneFinder() {
    const sel = document.getElementById("zone-select");
    const out = document.getElementById("zone-result");
    if (!sel || !out) return;

    const params = new URLSearchParams(window.location.search);
    const urlZone = params.get("zone");
    const prev = (!sel.dataset.init && urlZone) ? urlZone : (sel.value || "1");
    sel.dataset.init = "1";

    sel.innerHTML = DATA.zones.map((z) =>
      `<option value="${z.id}">${state.lang === "bn" ? z.bn : z.en} (${state.lang === "bn" ? z.wards : z.wardsEn})</option>`
    ).join("");
    if (DATA.zones.some((z) => String(z.id) === String(prev))) sel.value = String(prev);

    const areaQuery = (state.zoneAreaQuery || "").trim();
    const dsccHit = areaQuery ? detectDsccArea(areaQuery) : null;

    if (dsccHit) {
      out.innerHTML = `
        <div class="dscc-alert-inline">
          <div class="zone-result-name" style="color:var(--amber-700)">⚠️ ${state.lang === "bn" ? `${dsccHit.bn} — ঢাকা দক্ষিণ সিটি কর্পোরেশন (DSCC) এলাকা` : `${dsccHit.en} — Dhaka South City Corporation (DSCC) Area`}</div>
          <div class="zone-result-meta">${state.lang === "bn" ? "এই এলাকাটি ডিএনসিসি'র পরিবর্তে ঢাকা দক্ষিণ সিটি কর্পোরেশন (DSCC)-এর অধীনে। সরাসরি সেবা পেতে নিচের লিংকে যান:" : "This neighborhood is served by Dhaka South City Corporation (DSCC) rather than DNCC. Access official DSCC services below:"}</div>
          <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
            <a href="https://dscc.gov.bd" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${state.lang === "bn" ? "DSCC পোর্টাল (dscc.gov.bd) ↗" : "Visit DSCC Portal (dscc.gov.bd) ↗"}</a>
            <a href="tel:333" class="btn btn-secondary btn-sm">☎ ${state.lang === "bn" ? "জাতীয় তথ্য ৩৩৩" : "Call 333"}</a>
          </div>
        </div>
      `;
      return;
    }

    let matchedArea = null;
    if (areaQuery) {
      const normA = normalizeSearchText(areaQuery);
      const areas = DATA.neighborhoods || [];
      matchedArea = areas.find((n) => normalizeSearchText(`${n.bn} ${n.en} ${n.aliases}`).includes(normA))
        || areas.find((n) => {
          const hay = normalizeSearchText(`${n.bn} ${n.en} ${n.wardBn} ${n.wardEn} ${n.aliases}`);
          return hay.includes(normA) || normA.split(" ").every((tok) => tok.length >= 2 && hay.includes(tok));
        });
      if (matchedArea) sel.value = String(matchedArea.zoneId);
    }

    const z = DATA.zones.find((item) => String(item.id) === sel.value) || DATA.zones[0];
    const zoneAreas = (DATA.neighborhoods || []).filter((n) => n.zoneId === z.id);
    const areaLine = matchedArea
      ? `<div class="zone-match-pill">✓ ${state.lang === "bn" ? `পাওয়া গেছে: ${matchedArea.bn} (${matchedArea.wardBn})` : `Matched: ${matchedArea.en} (${matchedArea.wardEn})`}</div>`
      : (zoneAreas.length ? `<div class="zone-result-meta">${state.lang === "bn" ? "প্রধান এলাকাসমূহ" : "Key Areas"}: ${zoneAreas.map((a) => state.lang === "bn" ? a.bn : a.en).join(" · ")}</div>` : "");

    out.innerHTML = `
      ${areaLine}
      <div class="zone-result-name">${state.lang === "bn" ? `আঞ্চলিক নির্বাহী কর্মকর্তার কার্যালয়, ${z.bn}` : `Regional Executive Officer, ${z.en}`}</div>
      <div class="zone-result-meta">${state.lang === "bn" ? "অন্তর্ভুক্ত ওয়ার্ড" : "Covered Wards"}: <strong>${state.lang === "bn" ? z.wards : z.wardsEn}</strong></div>
      <div class="zone-result-meta">${state.lang === "bn" ? "ঠিকানা" : "Address"}: ${state.lang === "bn" ? z.office : z.officeEn}</div>
      <div class="zone-result-meta">${state.lang === "bn" ? "ফোন" : "Phone"}: <a href="tel:${bnToEnDigits(z.phone).replace(/[^0-9+]/g, "")}" style="color:var(--brand-700);font-weight:700;text-decoration:underline">${z.phone}</a></div>
    `;
  }

  function renderLeaders() {
    const grid = document.getElementById("leadership-grid");
    if (!grid) return;
    grid.innerHTML = DATA.leaders.map((l) => `
      <article class="leader-card">
        ${l.photo
          ? `<img class="leader-card-photo" src="${escapeHtml(l.photo)}" alt="${escapeHtml(l.name[state.lang])}" loading="lazy" />`
          : `<div class="leader-avatar" aria-hidden="true">${escapeHtml(l.initials)}</div>`}
        <span class="leader-role">${escapeHtml(l.role[state.lang])}</span>
        <h3 class="leader-name">${escapeHtml(l.name[state.lang])}</h3>
        <p class="leader-org">${escapeHtml(l.org[state.lang])}</p>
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
    const q = normalizeSearchText(query || "");
    const items = DATA.hotlines.filter((h) =>
      !q || h.num.includes(q) || bnToEnDigits(h.bnNum).includes(q) || normalizeSearchText(h.bn).includes(q) || normalizeSearchText(h.en).includes(q)
    );
    list.innerHTML = items.map((h) => `
      <a class="all-hotline-item" href="tel:${h.num}">
        <span>${h[state.lang]}</span>
        <strong>${state.lang === "bn" ? h.bnNum : h.num}</strong>
      </a>
    `).join("");
  }

  /* ================= UNIFIED INTERACTIVE SEARCH CONTROLLER ================= */
  function attachVoiceSearch(btn, input, onResult, statusEl) {
    if (!btn || !input || btn.dataset.voiceBound) return;
    btn.dataset.voiceBound = "1";
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    btn.addEventListener("click", () => {
      if (!SpeechRec) {
        if (statusEl) {
          statusEl.textContent = state.lang === "bn"
            ? "এই ব্রাউজারে ভয়েস সার্চ সমর্থিত নয়—অনুগ্রহ করে টাইপ করুন (বাংলা / English / Banglish)।"
            : "Voice search is not supported in this browser—please type in English, Bangla, or Banglish.";
          statusEl.classList.add("show");
        }
        input.focus();
        return;
      }

      const rec = new SpeechRec();
      rec.lang = state.lang === "bn" ? "bn-BD" : "en-US";
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      btn.classList.add("listening");
      btn.setAttribute("aria-pressed", "true");
      if (statusEl) {
        statusEl.textContent = state.lang === "bn" ? "🎤 শুনছি... আপনার প্রশ্ন বা এলাকার নাম বলুন" : "🎤 Listening... Speak a service, area, or hotline";
        statusEl.classList.add("show");
      }

      rec.onresult = (event) => {
        const transcript = event.results && event.results[0] && event.results[0][0] ? event.results[0][0].transcript : "";
        if (transcript) {
          input.value = transcript;
          onResult(transcript);
          input.focus();
        }
      };
      rec.onerror = () => {
        if (statusEl) {
          statusEl.textContent = state.lang === "bn" ? "মাইক্রোফোন অনুমতি পাওয়া যায়নি বা কথা শোনা যায়নি।" : "Could not capture voice—please check microphone permission or type.";
          statusEl.classList.add("show");
        }
      };
      rec.onend = () => {
        btn.classList.remove("listening");
        btn.setAttribute("aria-pressed", "false");
      };
      try { rec.start(); } catch {}
    });
  }

  function handleUnifiedResultActivate(item, closeFn) {
    if (item.isTel) {
      window.location.href = sanitizeHref(item.href);
      return;
    }
    if (item.action === "open-animal") {
      const awModal = document.getElementById("animal-welfare-modal");
      const awModalBody = document.getElementById("animal-welfare-modal-body");
      if (awModal && awModalBody) {
        if (closeFn) closeFn();
        awModal.classList.add("open");
        renderAnimalComplaintBox(awModalBody, { inModal: true });
        return;
      }
    }
    if (item.roadWorkId) {
      const rw = (DATA.roadWorks || []).find((r) => r.id === item.roadWorkId);
      const rwSec = document.getElementById("road-works");
      if (rw && rwSec) {
        if (closeFn) closeFn();
        rwSec.scrollIntoView({ behavior: "smooth", block: "start" });
        openRoadWorkModal(rw);
        return;
      }
    }
    if (item.zoneId && document.getElementById("zone-select")) {
      if (closeFn) closeFn();
      state.zoneAreaQuery = "";
      const areaIn = document.getElementById("zone-area-input");
      if (areaIn) areaIn.value = "";
      const sel = document.getElementById("zone-select");
      sel.value = String(item.zoneId);
      renderZoneFinder();
      document.getElementById("zones").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (item.noticeCat && document.getElementById("notice-list")) {
      if (closeFn) closeFn();
      state.noticeTab = item.noticeCat === "notice" ? "all" : item.noticeCat;
      renderNotices();
      document.getElementById("notices").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (item.innerCat && document.getElementById("inner-action-cards")) {
      if (closeFn) closeFn();
      state.innerCat = item.innerCat;
      renderInnerHub();
      const target = item.scrollTarget ? document.getElementById(item.scrollTarget) : document.getElementById("inner-action-cards");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (item.scrollTarget && document.getElementById(item.scrollTarget)) {
      if (closeFn) closeFn();
      document.getElementById(item.scrollTarget).scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (closeFn) closeFn();
    window.location.href = sanitizeHref(item.href);
  }

  function mountUnifiedSearch(cfg) {
    const { input, panel, voiceBtn, statusEl, form, container, isModal, closeFn } = cfg;
    if (!input || !panel) return;

    let activeDomain = "all";
    let activeIdx = -1;
    let currentItems = [];

    const DOMAIN_LABELS = {
      all: { bn: "সকল", en: "All" },
      roadwork: { bn: "সড়ক নির্মাণ", en: "Road Works" },
      service: { bn: "সেবা", en: "Services" },
      zone: { bn: "এলাকা ও ওয়ার্ড", en: "Wards & Zones" },
      hotline: { bn: "হটলাইন", en: "Hotlines" },
      facility: { bn: "সুবিধাদি", en: "Facilities" },
      notice: { bn: "নোটিশ/দরপত্র", en: "Notices" },
      charter: { bn: "ফি, দলিল ও FAQ", en: "Fees & FAQs" }
    };

    function renderPanel(rawVal) {
      const val = (rawVal || "").trim();
      const lang = state.lang;
      activeIdx = -1;

      if (!val) {
        if (statusEl) {
          statusEl.textContent = "";
          statusEl.classList.remove("show");
        }
        const recents = getRecentSearches();
        if (!recents.length && !isModal) {
          panel.classList.remove("open");
          return;
        }
        const quickSuggestions = lang === "bn"
          ? ["বনানী", "মিরপুর-১০", "হোল্ডিং ট্যাক্স", "নামজারী", "ডেঙ্গু", "পথপ্রাণী নির্যাতন অভিযোগ বক্স", "৯৯৯", "ধানমন্ডি", "DNCC-2026-84921"]
          : ["Banani", "Mirpur-10", "jonmo nibondhon", "Holding Tax", "Dengue", "Stray Animal Abused Complaint Box", "999", "Dhanmondi", "DNCC-2026-84921"];

        panel.innerHTML = `
          <div class="search-empty-state">
            ${recents.length ? `
              <div class="search-recent-head">
                <span>${lang === "bn" ? "সাম্প্রতিক অনুসন্ধান" : "Recent Searches"}</span>
                <button type="button" class="search-clear-recent">${lang === "bn" ? "মুছুন" : "Clear"}</button>
              </div>
              <div class="search-suggestion-pills">
                ${recents.map((r) => `<button type="button" class="search-pill-btn" data-suggest-q="${escapeHtml(r)}">↺ ${escapeHtml(r)}</button>`).join("")}
              </div>
            ` : ""}
            <div class="search-recent-head" style="margin-top:${recents.length ? "12px" : "0"}">
              <span>${lang === "bn" ? "দ্রুত পরীক্ষা করুন (বাংলা / English / Banglish / ওয়ার্ড / ট্র্যাকিং)" : "Try Searching (English / Bangla / Banglish / Area / Tracking ID)"}</span>
            </div>
            <div class="search-suggestion-pills">
              ${quickSuggestions.map((s) => `<button type="button" class="search-pill-btn" data-suggest-q="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join("")}
            </div>
          </div>
        `;
        panel.classList.add("open");
        wireSuggestions();
        return;
      }

      const index = buildUnifiedIndex();
      const tokenGroups = getQueryTokenGroups(val);
      const trackCode = detectTrackingQuery(val);
      const dsccHit = detectDsccArea(val);

      const scored = [];
      for (const entry of index) {
        const sc = scoreSearchEntry(entry, val, tokenGroups);
        if (sc > 0) scored.push({ entry, sc });
      }
      scored.sort((a, b) => b.sc - a.sc);

      const counts = { all: scored.length, roadwork: 0, service: 0, zone: 0, hotline: 0, facility: 0, notice: 0, charter: 0 };
      scored.forEach((s) => { counts[s.entry.domain] = (counts[s.entry.domain] || 0) + 1; });

      if (activeDomain !== "all" && !counts[activeDomain]) activeDomain = "all";
      const visible = (activeDomain === "all" ? scored : scored.filter((s) => s.entry.domain === activeDomain)).slice(0, isModal ? 18 : 10);
      currentItems = visible.map((v) => v.entry);

      if (statusEl) {
        statusEl.textContent = lang === "bn"
          ? `${scored.length}টি তথ্য পাওয়া গেছে`
          : `${scored.length} matching records found`;
      }

      const tabsHtml = scored.length ? `
        <div class="search-filter-bar" role="tablist" aria-label="Filter results by category">
          ${Object.keys(DOMAIN_LABELS).filter((d) => d === "all" || counts[d] > 0).map((d) => `
            <button type="button" role="tab" class="search-cat-pill ${activeDomain === d ? "active" : ""}" data-search-domain="${d}" aria-selected="${activeDomain === d}">
              ${DOMAIN_LABELS[d][lang]} <span class="search-pill-count">${counts[d]}</span>
            </button>
          `).join("")}
        </div>
      ` : "";

      let specialHtml = "";
      if (trackCode) {
        const isAw = trackCode.startsWith("DNCC-AW-");
        specialHtml += `
          <div class="search-instant-card instant-track">
            <div>
              <div class="instant-kicker">${lang === "bn" ? "⚡ তাৎক্ষণিক আবেদন ট্র্যাকার" : "⚡ Instant Live Application Tracker"}</div>
              <strong>${escapeHtml(trackCode)}</strong> —
              <span>${isAw
                ? (lang === "bn" ? "প্রাণী কল্যাণ সেল · প্রমাণ যাচাই চলমান (ধাপ ২/৪)" : "Animal Welfare Cell · Evidence Review (Step 2/4)")
                : (lang === "bn" ? "অঞ্চল-১ (উত্তরা) · ফি পরিশোধ অপেক্ষমাণ (ধাপ ৩/৪)" : "Zone 1 (Uttara) · Awaiting Digital Payment (Step 3/4)")}</span>
            </div>
            <a href="services.html?track=${encodeURIComponent(trackCode)}${isAw ? "#animal-welfare" : "#tax"}" class="btn btn-primary btn-sm">${lang === "bn" ? "বিস্তারিত ট্র্যাক →" : "Full Tracker →"}</a>
          </div>
        `;
      }
      if (dsccHit) {
        specialHtml += `
          <div class="search-instant-card instant-dscc">
            <div>
              <div class="instant-kicker">⚠️ ${lang === "bn" ? "ঢাকা দক্ষিণ সিটি কর্পোরেশন (DSCC) এলাকা" : "Dhaka South City Corporation (DSCC) Jurisdiction"}</div>
              <strong>${escapeHtml(dsccHit[lang])}</strong> —
              <span>${lang === "bn" ? "এই এলাকাটি DSCC-এর অধীনে। সরাসরি সেবা পেতে dscc.gov.bd পোর্টাল দেখুন।" : "This area is under Dhaka South City Corporation (DSCC), not DNCC."}</span>
            </div>
            <a href="https://dscc.gov.bd" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">dscc.gov.bd ↗</a>
          </div>
        `;
      }

      let bodyHtml = "";
      if (!currentItems.length && !specialHtml) {
        bodyHtml = `
          <div class="search-empty-box">
            <strong>${lang === "bn" ? `“${escapeHtml(val)}” এর কোনো সরাসরি ফলাফল পাওয়া যায়নি।` : `No exact results found for “${escapeHtml(val)}”.`}</strong>
            <p style="margin:6px 0 10px;font-size:0.84rem;color:var(--ink-600)">${lang === "bn" ? "এলাকার নাম (বনানী, মিরপুর-১০), সেবা (ট্যাক্স, নামজারী, ডেঙ্গু) অথবা ২৪/৭ হটলাইন ১৬১০৬ নম্বরে কল করুন।" : "Try an area name (Banani, Mirpur-10), Banglish term (jonmo nibondhon, namjari), or call DNCC 24/7 hotline 16106."}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <a href="tel:16106" class="btn btn-primary btn-sm">☎ ${lang === "bn" ? "কল করুন ১৬১০৬" : "Call 16106"}</a>
              <a href="services.html" class="btn btn-secondary btn-sm">${lang === "bn" ? "সকল সেবাসমূহ দেখুন →" : "Browse All Services →"}</a>
            </div>
          </div>
        `;
      } else {
        bodyHtml = `
          <div class="search-results-list" role="listbox">
            ${currentItems.map((item, idx) => `
              <a id="${panel.id}-opt-${idx}" role="option" aria-selected="false" class="search-result-item" data-sr-idx="${idx}" href="${escapeHtml(sanitizeHref(item.href))}">
                <div class="search-result-main">
                  <div class="search-result-title">${highlightText(item.title[lang], val)}</div>
                  <div class="search-result-sub">${highlightText(item.sub[lang], val)}</div>
                </div>
                <span class="status-pill ${item.badgeClass}">${item.badge[lang]}</span>
              </a>
            `).join("")}
          </div>
        `;
      }

      const footerHint = `
        <div class="search-panel-footer">
          <span>${lang === "bn" ? "↑↓ নেভিগেট · Enter খুলুন · Esc বন্ধ" : "↑↓ Navigate · Enter Open · Esc Close"}</span>
          <span>${lang === "bn" ? `মোট ${scored.length}টি তথ্য` : `${scored.length} total matches`}</span>
        </div>
      `;

      panel.innerHTML = `${tabsHtml}${specialHtml}${bodyHtml}${footerHint}`;
      panel.classList.add("open");

      panel.querySelectorAll("[data-search-domain]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          activeDomain = btn.getAttribute("data-search-domain");
          renderPanel(input.value);
          input.focus();
        });
      });

      panel.querySelectorAll("[data-sr-idx]").forEach((el) => {
        el.addEventListener("click", (e) => {
          const idx = parseInt(el.getAttribute("data-sr-idx"), 10);
          const item = currentItems[idx];
          if (!item) return;
          e.preventDefault();
          saveRecentSearch(input.value);
          handleUnifiedResultActivate(item, closeFn);
        });
      });
    }

    function wireSuggestions() {
      panel.querySelectorAll("[data-suggest-q]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const q = btn.getAttribute("data-suggest-q");
          input.value = q;
          activeDomain = "all";
          renderPanel(q);
          input.focus();
        });
      });
      const clearBtn = panel.querySelector(".search-clear-recent");
      if (clearBtn) {
        clearBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          clearRecentSearches();
          renderPanel("");
        });
      }
    }

    function updateKeyboardHighlight() {
      const options = panel.querySelectorAll("[data-sr-idx]");
      options.forEach((opt, i) => {
        const sel = i === activeIdx;
        opt.classList.toggle("kbd-active", sel);
        opt.setAttribute("aria-selected", String(sel));
        if (sel) {
          input.setAttribute("aria-activedescendant", opt.id);
          opt.scrollIntoView({ block: "nearest" });
        }
      });
      if (activeIdx < 0) input.removeAttribute("aria-activedescendant");
    }

    input.addEventListener("input", () => {
      activeDomain = "all";
      renderPanel(input.value);
    });
    input.addEventListener("focus", () => renderPanel(input.value));
    input.addEventListener("keydown", (e) => {
      if (!panel.classList.contains("open")) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (currentItems.length) {
          activeIdx = (activeIdx + 1) % currentItems.length;
          updateKeyboardHighlight();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (currentItems.length) {
          activeIdx = (activeIdx - 1 + currentItems.length) % currentItems.length;
          updateKeyboardHighlight();
        }
      } else if (e.key === "Enter" && activeIdx >= 0 && currentItems[activeIdx]) {
        e.preventDefault();
        saveRecentSearch(input.value);
        handleUnifiedResultActivate(currentItems[activeIdx], closeFn);
      } else if (e.key === "Escape") {
        if (isModal && closeFn) closeFn();
        else panel.classList.remove("open");
      }
    });

    if (form) {
      form.addEventListener("submit", (e) => {
        const val = input.value.trim();
        if (!val) {
          e.preventDefault();
          renderPanel("");
          input.focus();
          return;
        }
        saveRecentSearch(val);
        if (activeIdx >= 0 && currentItems[activeIdx]) {
          e.preventDefault();
          handleUnifiedResultActivate(currentItems[activeIdx], closeFn);
          return;
        }
        const trackCode = detectTrackingQuery(val);
        if (trackCode) {
          e.preventDefault();
          window.location.href = `services.html?track=${encodeURIComponent(trackCode)}${trackCode.startsWith("DNCC-AW-") ? "#animal-welfare" : "#tax"}`;
          return;
        }
        if (form.getAttribute("action") === "services.html") {
          e.preventDefault();
          window.location.href = `services.html?q=${encodeURIComponent(val)}`;
        } else {
          e.preventDefault();
          renderPanel(val);
        }
      });
    }

    if (!isModal && container) {
      document.addEventListener("click", (e) => {
        if (!e.target.closest(container)) panel.classList.remove("open");
      });
    }

    attachVoiceSearch(voiceBtn, input, (text) => {
      activeDomain = "all";
      renderPanel(text);
    }, statusEl);

    activeSearchRefreshers.push(() => {
      if (panel.classList.contains("open")) renderPanel(input.value);
    });

    return { renderPanel };
  }

  function ensureGlobalSearchModal() {
    let modal = document.getElementById("global-search-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "global-search-modal";
      modal.className = "modal-backdrop";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-labelledby", "global-search-modal-title");
      modal.innerHTML = `
        <div class="modal-dialog modal-wide global-search-dialog">
          <div class="modal-header">
            <h3 id="global-search-modal-title" style="margin:0" data-i18n="search_modal_title">ঢাকা নাগরিক সকল তথ্য অনুসন্ধান</h3>
            <button type="button" id="btn-close-global-search" class="modal-close" aria-label="Close">✕</button>
          </div>
          <form id="global-search-form" class="global-search-bar" role="search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" style="color:var(--ink-500);flex-shrink:0">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" stroke-linecap="round" />
            </svg>
            <input id="global-search-input" class="hero-search-input" type="search" autocomplete="off" data-i18n-placeholder="search_modal_placeholder" placeholder="লিখুন বা বলুন: বনানী, মিরপুর-১০, হোল্ডিং ট্যাক্স, ৯৯৯..." />
            <button type="button" id="global-voice-btn" class="voice-btn" aria-pressed="false" data-i18n-title="search_voice_title" title="Voice Search">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
            </button>
          </form>
          <div id="global-search-status" class="search-live-status" aria-live="polite"></div>
          <div id="global-search-results" class="global-search-results open"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    const closeModal = () => modal.classList.remove("open");
    const openModal = (prefill) => {
      applyTranslations();
      modal.classList.add("open");
      const inp = document.getElementById("global-search-input");
      if (inp) {
        if (typeof prefill === "string") inp.value = prefill;
        setTimeout(() => {
          inp.focus();
          api.renderPanel(inp.value);
        }, 30);
      }
    };

    const api = mountUnifiedSearch({
      input: document.getElementById("global-search-input"),
      panel: document.getElementById("global-search-results"),
      voiceBtn: document.getElementById("global-voice-btn"),
      statusEl: document.getElementById("global-search-status"),
      form: document.getElementById("global-search-form"),
      isModal: true,
      closeFn: closeModal
    });

    const closeBtn = document.getElementById("btn-close-global-search");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

    document.querySelectorAll("[data-open-global-search]").forEach((btn) => {
      btn.addEventListener("click", () => openModal());
    });

    document.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName || "").toLowerCase();
      const typing = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (modal.classList.contains("open")) closeModal();
        else openModal();
      } else if (e.key === "/" && !typing && !modal.classList.contains("open")) {
        e.preventDefault();
        openModal();
      } else if (e.key === "Escape" && modal.classList.contains("open")) {
        closeModal();
      }
    });

    return { openModal, closeModal };
  }

  function setupSmartSearch() {
    // 1. Homepage Hero Unified Search
    const heroInput = document.getElementById("hero-search-input");
    const heroDrop = document.getElementById("search-dropdown");
    if (heroInput && heroDrop) {
      const heroApi = mountUnifiedSearch({
        input: heroInput,
        panel: heroDrop,
        voiceBtn: document.getElementById("hero-voice-btn"),
        statusEl: document.getElementById("hero-search-status"),
        form: heroInput.closest("form"),
        container: ".hero-search-wrap",
        isModal: false
      });

      document.querySelectorAll("[data-chip-query]").forEach((chip) => {
        chip.addEventListener("click", () => {
          const q = chip.getAttribute("data-chip-query") || chip.textContent.trim();
          heroInput.value = q;
          heroApi.renderPanel(q);
          heroInput.focus();
        });
      });
    }

    // 2. Services Hub Unified Search (services.html)
    const srvInput = document.getElementById("services-search-input");
    const srvDrop = document.getElementById("services-search-dropdown");
    if (srvInput && srvDrop) {
      const srvApi = mountUnifiedSearch({
        input: srvInput,
        panel: srvDrop,
        voiceBtn: document.getElementById("services-voice-btn"),
        statusEl: document.getElementById("services-search-status"),
        form: srvInput.closest("form"),
        container: ".services-search-wrap",
        isModal: false
      });
      const params = new URLSearchParams(window.location.search);
      const urlQ = sanitizeQueryParam(params.get("q"), 120);
      if (urlQ) {
        srvInput.value = urlQ;
        srvApi.renderPanel(urlQ);
      }
    }

    // 3. Global Ctrl+K Command Palette on ALL pages
    ensureGlobalSearchModal();

    // 4. Inline Notice Board Search (index.html)
    const noticeInput = document.getElementById("notice-search-input");
    if (noticeInput) {
      noticeInput.addEventListener("input", () => {
        state.noticeQuery = noticeInput.value;
        renderNotices();
      });
    }

    // 5. Inline Zone / Area Resolver Input (index.html)
    const zoneAreaInput = document.getElementById("zone-area-input");
    if (zoneAreaInput) {
      zoneAreaInput.addEventListener("input", () => {
        state.zoneAreaQuery = zoneAreaInput.value;
        renderZoneFinder();
      });
    }

    // 6. Inline Citizen Charter SLA Table Filter (services.html)
    const slaInput = document.getElementById("sla-search-input");
    if (slaInput) {
      slaInput.addEventListener("input", () => {
        state.slaQuery = slaInput.value;
        renderSlaTable();
      });
    }
  }

  /* ================= INNER PAGE: SERVICES HUB ================= */
  function renderSlaTable() {
    const slaBody = document.getElementById("sla-table-body");
    if (!slaBody) return;
    const catObj = DATA.innerCategories[state.innerCat] || DATA.innerCategories.tax;
    const q = (state.slaQuery || "").trim();

    let rows = catObj.sla;
    if (q) {
      const allRows = Object.keys(DATA.innerCategories).flatMap((k) => DATA.innerCategories[k].sla);
      const tokenGroups = getQueryTokenGroups(q);
      rows = allRows.filter((r) => {
        const hay = normalizeSearchText(`${r.sBn} ${r.sEn} ${r.feeBn} ${r.feeEn} ${r.timeBn} ${r.timeEn} ${r.offBn} ${r.offEn}`);
        return tokenGroups.every((grp) => grp.some((v) => hay.includes(v)));
      });
    }

    if (!rows.length) {
      slaBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--ink-600)">${state.lang === "bn" ? "কোনো মিল পাওয়া যায়নি।" : "No matching Citizen Charter records found."}</td></tr>`;
      return;
    }

    slaBody.innerHTML = rows.map((r) => `
      <tr>
        <td><strong>${q ? highlightText(state.lang === "bn" ? r.sBn : r.sEn, q) : escapeHtml(state.lang === "bn" ? r.sBn : r.sEn)}</strong></td>
        <td>${q ? highlightText(state.lang === "bn" ? r.feeBn : r.feeEn, q) : escapeHtml(state.lang === "bn" ? r.feeBn : r.feeEn)}</td>
        <td><span class="status-pill status-online">${state.lang === "bn" ? r.timeBn : r.timeEn}</span></td>
        <td>${state.lang === "bn" ? r.offBn : r.offEn}</td>
      </tr>
    `).join("");
  }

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

    renderSlaTable();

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

    const MAX_AW_FILES = 5;
    const MAX_AW_BYTES = 50 * 1024 * 1024; // 50 MB per file

    async function hasValidMediaMagicBytes(file, isVideo) {
      try {
        const buf = await file.slice(0, 12).arrayBuffer();
        const b = new Uint8Array(buf);
        if (b.length < 4) return false;
        // JPEG (FF D8 FF)
        if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return !isVideo;
        // PNG (89 50 4E 47)
        if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return !isVideo;
        // WebP (RIFF....WEBP)
        if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b.length >= 12 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return !isVideo;
        // WebM / Matroska (1A 45 DF A3)
        if (b[0] === 0x1A && b[1] === 0x45 && b[2] === 0xDF && b[3] === 0xA3) return isVideo;
        // MP4 / QuickTime MOV ('ftyp' at bytes 4..7)
        if (b.length >= 8 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return isVideo;
        return false;
      } catch {
        return false;
      }
    }

    async function addFiles(fileList) {
      if (!fileList || !fileList.length) return;
      let errMsg = "";
      for (const file of Array.from(fileList)) {
        if (awState.files.length >= MAX_AW_FILES) {
          errMsg = state.lang === "bn" ? "সর্বোচ্চ ৫টি ফাইল আপলোড করা যাবে।" : "Maximum 5 evidence files allowed per report.";
          break;
        }
        if (/\.svg$/i.test(file.name) || file.type === "image/svg+xml") {
          errMsg = state.lang === "bn" ? "নিরাপত্তার জন্য SVG ফাইল গ্রহণযোগ্য নয় (JPG/PNG/WebP/MP4 দিন)।" : "SVG files are blocked for security. Please upload JPG, PNG, WebP, MP4, MOV, or WebM.";
          continue;
        }
        const isVideo = /^(video\/mp4|video\/quicktime|video\/webm)$/i.test(file.type) || /\.(mp4|mov|webm)$/i.test(file.name);
        const isImage = /^(image\/jpeg|image\/png|image\/webp)$/i.test(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);
        if (!isVideo && !isImage) {
          errMsg = c.uploadInvalid;
          continue;
        }
        if (file.size > MAX_AW_BYTES) {
          errMsg = state.lang === "bn" ? "প্রতিটি ফাইল সর্বোচ্চ ৫০ মেগাবাইট হতে পারবে।" : "Each file must be 50 MB or smaller.";
          continue;
        }
        const validHeader = await hasValidMediaMagicBytes(file, isVideo);
        if (!validHeader) {
          errMsg = state.lang === "bn" ? "ফাইলটির ভেতরের ফরম্যাট সঠিক ভিডিও বা ছবি নয় (সুরক্ষা যাচাই ব্যর্থ)।" : "File signature verification failed — upload a valid MP4/MOV/WebM video or JPG/PNG/WebP image.";
          continue;
        }
        awState.files.push({
          id: `f_${Date.now()}_${secureRandomDigits(1000, 9999)}`,
          file,
          url: URL.createObjectURL(file),
          isVideo,
          name: sanitizeQueryParam(file.name, 80),
          sizeLabel: formatBytes(file.size)
        });
      }
      if (fileErrEl) {
        fileErrEl.textContent = errMsg;
        fileErrEl.classList.toggle("show", Boolean(errMsg));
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

        const randomNum = secureRandomDigits(10000, 99999);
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
      const trackParam = sanitizeQueryParam(params.get("track"), 32);
      if (trackParam && !trInput.dataset.paramApplied) {
        trInput.dataset.paramApplied = "1";
        trInput.value = trackParam;
      }
      renderTrackerStatus(trInput.value);
    }
  }

  /* ================= OFFICIAL PORTAL SECTIONS (MATCHING 8 SCREENSHOTS) ================= */
  let galleryIdx = 0;
  let anthemTimer = null;
  let anthemSec = 0;

  function renderDirectoryBoxes(targetEl) {
    const host = targetEl || document.getElementById("directory-grid");
    if (!host || !DATA.directoryBoxes) return;
    const lang = state.lang;
    host.innerHTML = DATA.directoryBoxes.map((box) => `
      <article class="directory-card">
        <div class="directory-card-head">
          <div class="directory-icon-circle" aria-hidden="true">${box.icon}</div>
          <h3 class="directory-card-title">${escapeHtml(box.title[lang])}</h3>
        </div>
        <ul class="directory-list">
          ${box.items.map((it) => {
            const safeUrl = sanitizeHref(it.href);
            const isExt = safeUrl.startsWith("https://");
            return `<li><a href="${escapeHtml(safeUrl)}"${isExt ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(it[lang])}</a></li>`;
          }).join("")}
        </ul>
      </article>
    `).join("");
  }

  function openLeaderModal(leader) {
    const modal = document.getElementById("leader-detail-modal");
    const titleEl = document.getElementById("leader-modal-title");
    const bodyEl = document.getElementById("leader-modal-body");
    if (!modal || !titleEl || !bodyEl || !leader) return;
    const lang = state.lang;
    titleEl.textContent = leader.role[lang];
    bodyEl.innerHTML = `
      <div style="display:flex;align-items:center;gap:16px;margin-bottom:16px;flex-wrap:wrap">
        ${leader.photo
          ? `<img class="leader-modal-photo" src="${escapeHtml(leader.photo)}" alt="${escapeHtml(leader.name[lang])}" />`
          : `<div class="sidebar-leader-avatar" style="width:64px;height:64px;font-size:1.15rem">${escapeHtml(leader.initials)}</div>`}
        <div style="flex:1;min-width:180px">
          <strong style="font-size:1.08rem;display:block;color:var(--ink-900)">${escapeHtml(leader.name[lang])}</strong>
          <span style="font-size:0.84rem;color:var(--ink-600)">${escapeHtml(leader.org[lang])}</span>
        </div>
      </div>
      <p style="margin:0 0 14px;font-size:0.9rem;color:var(--ink-700)">${escapeHtml((leader.details && leader.details[lang]) || leader.org[lang])}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a href="tel:16106" class="btn btn-primary btn-sm">☎ DNCC 16106</a>
        <a href="services.html" class="btn btn-secondary btn-sm">${lang === "bn" ? "নাগরিক সেবাসমূহ →" : "Citizen Services →"}</a>
      </div>
    `;
    modal.classList.add("open");
  }

  function renderSidebarLeaders(targetEl) {
    const host = targetEl || document.getElementById("sidebar-leaders-host");
    if (!host || !DATA.leaders) return;
    const lang = state.lang;
    host.innerHTML = DATA.leaders.map((l, idx) => `
      <article class="sidebar-card">
        <div class="sidebar-card-head">${escapeHtml(l.role[lang])}</div>
        <div class="sidebar-card-body sidebar-leader-card">
          ${l.photo
            ? `<div class="sidebar-leader-photo-wrap"><img class="sidebar-leader-photo" src="${escapeHtml(l.photo)}" alt="${escapeHtml(l.name[lang])}" loading="lazy" /></div>`
            : `<div class="sidebar-leader-avatar" aria-hidden="true">${escapeHtml(l.initials)}</div>`}
          <h3 class="sidebar-leader-name">${escapeHtml(l.name[lang])}</h3>
          <p class="sidebar-leader-org">${escapeHtml(l.org[lang])}</p>
          <button type="button" class="sidebar-details-btn" data-leader-idx="${idx}">${lang === "bn" ? "বিস্তারিত" : "Details"}</button>
        </div>
      </article>
    `).join("");

    host.querySelectorAll("[data-leader-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-leader-idx"), 10);
        if (DATA.leaders[idx]) openLeaderModal(DATA.leaders[idx]);
      });
    });
  }

  function playAnthemMelody(btn, fillEl, timeEl) {
    if (anthemTimer) {
      clearInterval(anthemTimer);
      anthemTimer = null;
      btn.textContent = "▶";
      btn.setAttribute("aria-pressed", "false");
      return;
    }
    btn.textContent = "❚❚";
    btn.setAttribute("aria-pressed", "true");
    // Gentle Web Audio chime (first phrase of Amar Shonar Bangla, zero external requests)
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const notes = [330, 370, 415, 440, 415, 370, 330, 294];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.06, ctx.currentTime + i * 0.32);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.32 + 0.28);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.32);
          osc.stop(ctx.currentTime + i * 0.32 + 0.3);
        });
      }
    } catch {}
    anthemTimer = setInterval(() => {
      anthemSec = (anthemSec + 1) % 181;
      const m = Math.floor(anthemSec / 60);
      const s = String(anthemSec % 60).padStart(2, "0");
      if (timeEl) timeEl.textContent = `${m}:${s} / 3:00`;
      if (fillEl) fillEl.style.width = `${(anthemSec / 180) * 100}%`;
    }, 1000);
  }

  function renderSidebarWidgets(targetEl) {
    const host = targetEl || document.getElementById("sidebar-widgets-host");
    if (!host || !DATA.sidebarData) return;
    const lang = state.lang;
    const sb = DATA.sidebarData;
    const m = Math.floor(anthemSec / 60);
    const s = String(anthemSec % 60).padStart(2, "0");

    host.innerHTML = `
      <!-- Internal e-Services (Image 4) -->
      <article class="sidebar-card">
        <div class="sidebar-card-head">${lang === "bn" ? "অভ্যন্তরীণ ই-সেবা" : "Internal e-services"}</div>
        <div class="sidebar-card-body">
          <a href="${escapeHtml(sanitizeHref(sb.internalServices[0].href))}" target="_blank" rel="noopener noreferrer" class="eservice-banner webmail">
            <span aria-hidden="true">✉️</span>
            <span>${escapeHtml(sb.internalServices[0][lang])}</span>
          </a>
          <a href="${escapeHtml(sanitizeHref(sb.internalServices[1].href))}" class="eservice-banner erevenue">
            <span aria-hidden="true">💳</span>
            <span>${escapeHtml(sb.internalServices[1][lang])}</span>
          </a>
        </div>
      </article>

      <!-- Central e-Services (Image 4) -->
      <article class="sidebar-card">
        <div class="sidebar-card-head">${lang === "bn" ? "কেন্দ্রীয় ই-সেবা" : "Central e-services"}</div>
        <div class="sidebar-card-body">
          <a href="${escapeHtml(sanitizeHref(sb.centralServices[0].href))}" target="_blank" rel="noopener noreferrer" class="eservice-banner mygov">
            <span aria-hidden="true">🇧🇩</span>
            <span>${escapeHtml(sb.centralServices[0][lang])}</span>
          </a>
          <a href="${escapeHtml(sanitizeHref(sb.centralServices[1].href))}" class="eservice-banner webmail">
            <span aria-hidden="true">⚙️</span>
            <span>${escapeHtml(sb.centralServices[1][lang])}</span>
          </a>
        </div>
      </article>

      <!-- Important Links & BKKB (Images 3 & 4) -->
      <article class="sidebar-card">
        <div class="sidebar-card-head">${lang === "bn" ? "গুরুত্বপূর্ণ লিংক" : "Important links"}</div>
        <div class="sidebar-card-body">
          <ul class="sidebar-check-list">
            ${sb.importantLinks.map((lnk) => `
              <li><a href="${escapeHtml(sanitizeHref(lnk.href))}" target="_blank" rel="noopener noreferrer"><span class="check-dot" aria-hidden="true">✓</span><span>${escapeHtml(lnk[lang])}</span></a></li>
            `).join("")}
          </ul>
        </div>
      </article>

      <!-- National Anthem Player (Image 3) -->
      <article class="sidebar-card">
        <div class="sidebar-card-head">${lang === "bn" ? "জাতীয় সংগীত" : "National anthem"}</div>
        <div class="sidebar-card-body">
          <div class="anthem-box">
            <div style="font-size:0.8rem;font-weight:700;color:var(--brand-900)">${escapeHtml(lang === "bn" ? sb.nationalAnthem.titleBn : sb.nationalAnthem.titleEn)}</div>
            <div class="anthem-controls">
              <button type="button" class="anthem-play-btn" data-anthem-play aria-pressed="false" aria-label="Play National Anthem">▶</button>
              <span data-anthem-time style="font-size:0.78rem;font-weight:700;min-width:68px">${m}:${s} / 3:00</span>
              <div class="anthem-progress"><div class="anthem-progress-fill" data-anthem-fill style="width:${(anthemSec / 180) * 100}%"></div></div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-anthem-lyrics-toggle style="min-height:32px;font-size:0.78rem">${lang === "bn" ? "গানের কথা দেখুন" : "Show Lyrics"}</button>
            <div class="anthem-lyrics" data-anthem-lyrics>${escapeHtml(lang === "bn" ? sb.nationalAnthem.lyricsBn : sb.nationalAnthem.lyricsEn)}</div>
          </div>
        </div>
      </article>

      <!-- Social Media (Image 3) -->
      <article class="sidebar-card">
        <div class="sidebar-card-head">${lang === "bn" ? "সামাজিক যোগাযোগ" : "Social media"}</div>
        <div class="sidebar-card-body">
          <div class="social-row">
            <a href="${escapeHtml(sanitizeHref(sb.socialMedia[0].href))}" target="_blank" rel="noopener noreferrer" class="social-badge yt">▶ YouTube</a>
            <a href="${escapeHtml(sanitizeHref(sb.socialMedia[1].href))}" target="_blank" rel="noopener noreferrer" class="social-badge fb">f Facebook</a>
          </div>
        </div>
      </article>

      <!-- Innovation Corner (Images 2 & 3) -->
      <article class="sidebar-card">
        <div class="sidebar-card-head">${lang === "bn" ? "ইনোভেশন কর্নার" : "Innovation Corner"}</div>
        <div class="sidebar-card-body">
          <ul class="sidebar-check-list">
            ${sb.innovationCorner.map((item) => `
              <li><a href="${escapeHtml(sanitizeHref(item.href))}"><span class="check-dot" aria-hidden="true">✓</span><span>${escapeHtml(item[lang])}</span></a></li>
            `).join("")}
          </ul>
          <a href="app.html" class="btn btn-secondary btn-sm" style="width:100%">${lang === "bn" ? "সকল >" : "All >"}</a>
        </div>
      </article>

      <!-- Investment Education Program (Image 2) -->
      <article class="sidebar-card">
        <div class="sidebar-card-head">${lang === "bn" ? "বিনিয়োগ শিক্ষা কার্যক্রম" : "Investment education program"}</div>
        <div class="sidebar-card-body">
          <ul class="sidebar-check-list">
            ${sb.investmentEducation.map((item) => `
              <li><a href="${escapeHtml(sanitizeHref(item.href))}" target="_blank" rel="noopener noreferrer"><span class="check-dot" aria-hidden="true">✓</span><span>${escapeHtml(item[lang])}</span></a></li>
            `).join("")}
          </ul>
        </div>
      </article>

      <!-- Emergency Contact Sidebar (Images 1 & 2) -->
      <article class="sidebar-card">
        <div class="sidebar-card-head">${lang === "bn" ? "জরুরি যোগাযোগ" : "Emergency contact"}</div>
        <div class="sidebar-card-body">
          <a href="tel:333" class="sidebar-hotline-row">
            <span>${lang === "bn" ? "সরকারি তথ্য ও সেবা" : "Government information and services"}</span>
            <span class="sidebar-hotline-num">${lang === "bn" ? "৩৩৩" : "333"}</span>
          </a>
          <a href="tel:999" class="sidebar-hotline-row">
            <span>${lang === "bn" ? "জাতীয় জরুরি সেবা" : "Emergency services"}</span>
            <span class="sidebar-hotline-num">${lang === "bn" ? "৯৯৯" : "999"}</span>
          </a>
          <a href="tel:102" class="sidebar-hotline-row">
            <span>${lang === "bn" ? "ফায়ার সার্ভিস হটলাইন" : "Fire Service Hotline"}</span>
            <span class="sidebar-hotline-num">${lang === "bn" ? "১০২" : "102"}</span>
          </a>
          <a href="tel:16106" class="sidebar-hotline-row">
            <span>${lang === "bn" ? "ডিএনসিসি কল সেন্টার" : "DNCC Hotline"}</span>
            <span class="sidebar-hotline-num">${lang === "bn" ? "১৬১০৬" : "16106"}</span>
          </a>
          <button type="button" class="btn btn-secondary btn-sm" data-sidebar-open-hotlines style="width:100%">${lang === "bn" ? "সকল ২৩টি সেবা দেখুন ▾" : "See all services ▾"}</button>
        </div>
      </article>
    `;

    const playBtn = host.querySelector("[data-anthem-play]");
    const fillEl = host.querySelector("[data-anthem-fill]");
    const timeEl = host.querySelector("[data-anthem-time]");
    if (playBtn) playBtn.addEventListener("click", () => playAnthemMelody(playBtn, fillEl, timeEl));

    const lyrToggle = host.querySelector("[data-anthem-lyrics-toggle]");
    const lyrBox = host.querySelector("[data-anthem-lyrics]");
    if (lyrToggle && lyrBox) {
      lyrToggle.addEventListener("click", () => lyrBox.classList.toggle("open"));
    }

    const openAllBtn = host.querySelector("[data-sidebar-open-hotlines]");
    if (openAllBtn) {
      openAllBtn.addEventListener("click", () => {
        const hlModal = document.getElementById("hotlines-modal");
        if (hlModal) hlModal.classList.add("open");
        else window.location.href = "index.html#footer";
      });
    }
  }

  function renderVictoryCampaign(targetEl) {
    const host = targetEl || document.getElementById("victory-campaign-host");
    if (!host || !DATA.victoryCampaign) return;
    const lang = state.lang;
    const vc = DATA.victoryCampaign;
    host.innerHTML = `
      <article class="victory-card">
        <div class="victory-stage">
          <div style="font-size:0.78rem;font-weight:700;color:#a7f3d0;text-transform:uppercase;letter-spacing:0.03em">${escapeHtml(lang === "bn" ? vc.badgeBn : vc.badgeEn)}</div>
          <h2 style="margin:0;font-size:1.35rem;color:#ffffff">${escapeHtml(lang === "bn" ? vc.titleBn : vc.titleEn)}</h2>
          <div class="victory-play-row">
            <span style="font-size:0.86rem;color:#e2e8f0">${lang === "bn" ? "১৫টি বিজয় দিবস টিভিসি সিরিজ · জাতীয় তথ্য বাতায়ন" : "15-Episode Victory Day TVC Series · National Portal"}</span>
            <a href="${escapeHtml(sanitizeHref(vc.youtubeUrl))}" target="_blank" rel="noopener noreferrer" class="victory-play-pill">▶ ${lang === "bn" ? "ইউটিউবে দেখুন ↗" : "Watch on YouTube ↗"}</a>
          </div>
        </div>
        <div class="victory-body">
          <p style="margin:0;font-size:0.9rem;color:var(--ink-700)">${escapeHtml(lang === "bn" ? vc.descBn : vc.descEn)}</p>
          <div class="victory-themes">
            ${vc.themes.map((th) => `<span class="status-pill status-online">${escapeHtml(th[lang])}</span>`).join("")}
          </div>
        </div>
      </article>
    `;
  }

  function renderGalleryCarousel(targetEl) {
    const host = targetEl || document.getElementById("gallery-carousel-host");
    if (!host || !DATA.galleryItems || !DATA.galleryItems.length) return;
    const lang = state.lang;
    const items = DATA.galleryItems;
    const curr = items[galleryIdx % items.length];

    host.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap">
        <h2 style="margin:0;font-size:1.18rem">${lang === "bn" ? "মাঠপর্যায়ের কার্যক্রম ও ছবির গ্যালারি" : "DNCC Field Activities & Photo Gallery"}</h2>
        <span class="status-pill status-online">${escapeHtml(curr.tag[lang])}</span>
      </div>
      <div class="gallery-stage" style="background:linear-gradient(135deg, ${curr.accent}, #0f172a)">
        <p style="margin:0;font-size:0.92rem;color:#e2e8f0;max-width:640px">${escapeHtml(curr.desc[lang])}</p>
        <div class="gallery-caption-bar">${escapeHtml(curr.title[lang])}</div>
      </div>
      <div class="gallery-controls-row">
        <button type="button" class="btn btn-secondary btn-sm" data-gal-prev aria-label="Previous slide">←</button>
        <div class="gallery-thumbs">
          ${items.map((it, idx) => `
            <button type="button" class="gallery-thumb-btn ${idx === galleryIdx ? "active" : ""}" data-gal-idx="${idx}">${escapeHtml(it.tag[lang])}</button>
          `).join("")}
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-gal-next aria-label="Next slide">→</button>
      </div>
    `;

    const prevBtn = host.querySelector("[data-gal-prev]");
    const nextBtn = host.querySelector("[data-gal-next]");
    if (prevBtn) prevBtn.addEventListener("click", () => { galleryIdx = (galleryIdx - 1 + items.length) % items.length; renderGalleryCarousel(host); });
    if (nextBtn) nextBtn.addEventListener("click", () => { galleryIdx = (galleryIdx + 1) % items.length; renderGalleryCarousel(host); });
    host.querySelectorAll("[data-gal-idx]").forEach((b) => {
      b.addEventListener("click", () => { galleryIdx = parseInt(b.getAttribute("data-gal-idx"), 10); renderGalleryCarousel(host); });
    });
  }

  function renderAdminMap(mapHostEl, nagarHostEl) {
    const nagarHost = nagarHostEl || document.getElementById("nagar-bhaban-host");
    const mapHost = mapHostEl || document.getElementById("admin-map-host");
    if (!DATA.adminMap) return;
    const lang = state.lang;
    const am = DATA.adminMap;
    const selEl = document.getElementById("zone-select");
    const activeZoneId = parseInt((selEl && selEl.value) || "1", 10);

    if (nagarHost) {
      nagarHost.innerHTML = `
        <div class="nagar-bhaban-box">
          <div>
            <div style="font-size:0.78rem;font-weight:700;color:var(--crimson-700)">📍 ${lang === "bn" ? am.officeCoords.nameBn : am.officeCoords.nameEn}</div>
            <div style="font-size:0.88rem;color:var(--ink-700);margin-top:3px">${escapeHtml(lang === "bn" ? am.officeCoords.addressBn : am.officeCoords.addressEn)}</div>
          </div>
          <a href="${escapeHtml(sanitizeHref(am.officeCoords.mapsUrl))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${lang === "bn" ? "গুগল ম্যাপে দেখুন ↗" : "Open in Maps ↗"}</a>
        </div>
      `;
    }

    if (!mapHost) return;
    const zonePolys = [
      { id: 6, fill: "#fde68a", d: "M85,35 L165,30 L175,115 L95,120 Z", lx: 112, ly: 76 },
      { id: 1, fill: "#fca5a5", d: "M165,55 L220,55 L228,135 L175,135 Z", lx: 180, ly: 98 },
      { id: 7, fill: "#bfdbfe", d: "M220,45 L295,45 L290,145 L228,145 Z", lx: 238, ly: 96 },
      { id: 8, fill: "#93c5fd", d: "M295,35 L355,60 L355,155 L290,145 Z", lx: 302, ly: 102 },
      { id: 2, fill: "#a7f3d0", d: "M60,145 L170,145 L170,225 L65,220 Z", lx: 96, ly: 188 },
      { id: 9, fill: "#fbcfe8", d: "M235,155 L355,155 L345,235 L235,230 Z", lx: 274, ly: 196 },
      { id: 4, fill: "#6ee7b7", d: "M55,222 L165,226 L160,295 L50,288 Z", lx: 88, ly: 262 },
      { id: 3, fill: "#fef08a", d: "M175,215 L252,222 L245,342 L175,340 Z", lx: 194, ly: 286 },
      { id: 10, fill: "#bae6fd", d: "M252,232 L352,238 L342,328 L248,325 Z", lx: 278, ly: 285 },
      { id: 5, fill: "#fed7aa", d: "M65,292 L172,296 L172,360 L82,358 Z", lx: 104, ly: 330 }
    ];

    const rwPins = (DATA.roadWorks || []).map((rw) => {
      const pinColor = rw.severity === "closed" ? "#dc2626" : rw.severity === "partial" ? "#d97706" : "#1d4ed8";
      return `
        <g class="map-rw-pin" data-map-rw="${escapeHtml(rw.id)}" tabindex="0" role="button" aria-label="${escapeHtml(rw.road[lang])}">
          <title>${escapeHtml(rw.road[lang])} — ${escapeHtml(rw.delay[lang])}</title>
          <circle cx="${rw.mx}" cy="${rw.my}" r="11" class="map-rw-ring" stroke="${pinColor}" />
          <circle cx="${rw.mx}" cy="${rw.my}" r="6.5" fill="${pinColor}" stroke="#ffffff" stroke-width="1.8" />
          <text x="${rw.mx}" y="${rw.my + 3}" text-anchor="middle" font-size="8" font-weight="800" fill="#ffffff" pointer-events="none">!</text>
        </g>
      `;
    }).join("");

    mapHost.innerHTML = `
      <div class="admin-map-grid">
        <div class="dncc-map-frame">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px">
            <strong style="font-size:0.9rem;color:var(--brand-900)">${lang === "bn" ? "ঢাকা উত্তর সিটি কর্পোরেশন (প্রশাসনিক ও সড়ক নির্মাণ মানচিত্র)" : "Dhaka North City Corporation (Admin & Road Works Map)"}</strong>
            <span style="font-size:0.74rem;color:var(--ink-600)">${lang === "bn" ? "অঞ্চল বা (!) সড়ক চিহ্নে ক্লিক করুন" : "Click a Zone or (!) Road Alert pin"}</span>
          </div>
          <svg class="dncc-svg-map" viewBox="0 0 420 400" role="img" aria-label="Interactive DNCC Administrative and Road Construction Map Zones 1 to 10">
            <rect x="0" y="0" width="420" height="400" rx="10" fill="#f0f9ff" />
            <text x="210" y="18" text-anchor="middle" class="map-border-label">▲ ${escapeHtml(am.borders.north[lang])}</text>
            <text x="12" y="205" class="map-border-label" transform="rotate(-90 12 205)" text-anchor="middle">${escapeHtml(am.borders.west[lang])}</text>
            <text x="408" y="205" class="map-border-label" transform="rotate(90 408 205)" text-anchor="middle">${escapeHtml(am.borders.east[lang])}</text>
            <text x="210" y="390" text-anchor="middle" class="map-border-label" fill="#b91c1c">▼ ${escapeHtml(am.borders.south[lang])}</text>
            ${zonePolys.map((p) => `
              <path d="${p.d}" fill="${p.fill}" class="map-zone-poly ${p.id === activeZoneId ? "active" : ""}" data-map-zone="${p.id}" tabindex="0" role="button" aria-label="Zone ${p.id}" />
              <text x="${p.lx}" y="${p.ly}" class="map-zone-label">Zone-${String(p.id).padStart(2, "0")}</text>
            `).join("")}
            ${rwPins}
          </svg>
          <div style="font-size:0.75rem;color:var(--ink-600);margin-top:8px">
            <strong>${lang === "bn" ? "বাস্তবায়নে:" : "Implemented by:"}</strong> ${escapeHtml(am.implementedBy[lang])} · <strong>Scale:</strong> ${escapeHtml(am.scale)}
          </div>
        </div>

        <div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;text-align:center">
            <div style="background:var(--brand-50);border:1px solid var(--brand-200);border-radius:8px;padding:8px 4px">
              <strong style="display:block;color:var(--brand-900);font-size:0.88rem">${lang === "bn" ? am.areaSqKmBn : am.areaSqKm}</strong>
              <span style="font-size:0.7rem;color:var(--ink-600)">${lang === "bn" ? "আয়তন" : "Area"}</span>
            </div>
            <div style="background:var(--brand-50);border:1px solid var(--brand-200);border-radius:8px;padding:8px 4px">
              <strong style="display:block;color:var(--brand-900);font-size:0.88rem">10</strong>
              <span style="font-size:0.7rem;color:var(--ink-600)">${lang === "bn" ? "অঞ্চল" : "Zones"}</span>
            </div>
            <div style="background:var(--brand-50);border:1px solid var(--brand-200);border-radius:8px;padding:8px 4px">
              <strong style="display:block;color:var(--brand-900);font-size:0.88rem">54</strong>
              <span style="font-size:0.7rem;color:var(--ink-600)">${lang === "bn" ? "ওয়ার্ড" : "Wards"}</span>
            </div>
          </div>

          <strong style="font-size:0.82rem;color:var(--ink-900)">${lang === "bn" ? "অঞ্চলভিত্তিক ওয়ার্ড তালিকা (Zone-Wise Ward List)" : "Zone-Wise Ward List"}</strong>
          <table class="map-meta-table">
            <thead><tr><th>${lang === "bn" ? "অঞ্চল" : "Zone"}</th><th>${lang === "bn" ? "ওয়ার্ড নম্বর" : "Wards"}</th></tr></thead>
            <tbody>
              ${DATA.zones.map((z) => `
                <tr class="${z.id === activeZoneId ? "active-zone-row" : ""}" data-map-zone="${z.id}" style="cursor:pointer">
                  <td>Zone-${String(z.id).padStart(2, "0")}</td>
                  <td>${escapeHtml(lang === "bn" ? z.wards : z.wardsEn)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>

          <div style="margin-top:10px;font-size:0.74rem;color:var(--ink-600)">
            <strong>${lang === "bn" ? "মানচিত্র নির্দেশিকা (Legend):" : "Map Legend:"}</strong>
            ${am.legend.map((lg) => `<div style="display:flex;align-items:center;gap:6px;margin-top:3px"><span style="width:10px;height:10px;border-radius:2px;background:${lg.color};display:inline-block;flex-shrink:0"></span><span>${escapeHtml(lg[lang])}</span></div>`).join("")}
            <div style="display:flex;align-items:center;gap:6px;margin-top:4px"><span style="width:10px;height:10px;border-radius:50%;background:#dc2626;display:inline-block;flex-shrink:0"></span><span><strong>(!) ${lang === "bn" ? "চলমান সড়ক নির্মাণ (ক্লিক করে বিকল্প পথ দেখুন)" : "Active Road Construction (Click for Detour)"}</strong></span></div>
          </div>
        </div>
      </div>
    `;

    mapHost.querySelectorAll("[data-map-rw]").forEach((pin) => {
      const openPin = (e) => {
        if (e) e.stopPropagation();
        const rwId = pin.getAttribute("data-map-rw");
        const rw = (DATA.roadWorks || []).find((r) => r.id === rwId);
        if (rw) openRoadWorkModal(rw);
      };
      pin.addEventListener("click", openPin);
      pin.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPin(e); }
      });
    });

    mapHost.querySelectorAll("[data-map-zone]").forEach((el) => {
      const selectZone = () => {
        const zid = el.getAttribute("data-map-zone");
        const zSel = document.getElementById("zone-select");
        if (zSel) {
          state.zoneAreaQuery = "";
          const areaIn = document.getElementById("zone-area-input");
          if (areaIn) areaIn.value = "";
          zSel.value = zid;
          renderZoneFinder();
          renderAdminMap(mapHost, nagarHost);
        }
      };
      el.addEventListener("click", selectZone);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectZone(); }
      });
    });
  }

  function ensureRoadWorkModal() {
    let modal = document.getElementById("roadwork-detail-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "roadwork-detail-modal";
      modal.className = "modal-backdrop";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-labelledby", "rw-modal-title");
      modal.innerHTML = `
        <div class="modal-dialog modal-wide" style="max-width:640px">
          <div class="modal-header">
            <h3 id="rw-modal-title" style="margin:0">${escapeHtml(t("rw_modal_title"))}</h3>
            <button type="button" id="btn-close-rw-modal" class="modal-close" aria-label="Close">✕</button>
          </div>
          <div id="rw-modal-body"></div>
        </div>
      `;
      document.body.appendChild(modal);
      const closeBtn = modal.querySelector("#btn-close-rw-modal");
      if (closeBtn) closeBtn.addEventListener("click", () => modal.classList.remove("open"));
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.remove("open");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") modal.classList.remove("open");
      });
    }
    return modal;
  }

  function openRoadWorkModal(rw) {
    if (!rw) return;
    const modal = ensureRoadWorkModal();
    const titleEl = modal.querySelector("#rw-modal-title");
    const bodyEl = modal.querySelector("#rw-modal-body");
    if (!titleEl || !bodyEl) return;
    const lang = state.lang;
    const zone = DATA.zones.find((z) => z.id === rw.zoneId) || DATA.zones[0];
    const sevLabel = rw.severity === "closed"
      ? (lang === "bn" ? "🔴 সম্পূর্ণ বন্ধ · এড়িয়ে চলুন" : "🔴 Full Closure · Avoid Route")
      : rw.severity === "partial"
        ? (lang === "bn" ? "🟠 আংশিক লেন বন্ধ · তীব্র যানজট" : "🟠 Partial Lane Closure · Heavy Delay")
        : (lang === "bn" ? "🔵 রাতের কাজ (১১টা–৫টা · দিনে খোলা)" : "🔵 Night Work Only (11 PM–5 AM · Open Daytime)");
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rw.road.en + " Dhaka Bangladesh")}`;
    const safeTel = `tel:${String(rw.contactPhone || "16106").replace(/[^0-9+]/g, "")}`;
    const steps = (rw.detourSteps && rw.detourSteps[lang]) || [];

    titleEl.textContent = lang === "bn" ? "সড়ক নির্মাণ ও বিকল্প পথের বিস্তারিত" : "Road Construction & Detour Advisory";
    bodyEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <span class="rw-sev-badge ${escapeHtml(rw.severity)}">${escapeHtml(sevLabel)}</span>
        <span class="rw-delay-pill">⏱ ${escapeHtml(rw.delay[lang])}</span>
      </div>
      <h4 style="margin:0 0 4px;font-size:1.12rem;color:var(--ink-900)">${escapeHtml(rw.road[lang])}</h4>
      <p style="margin:0 0 12px;font-size:0.86rem;color:var(--ink-600)">${escapeHtml(rw.corridor[lang])} · ${escapeHtml(zone[lang])} (${escapeHtml(lang === "bn" ? rw.wardBn : rw.wardEn)})</p>

      <div class="rw-detour-box" style="margin-bottom:12px">
        <div class="rw-detour-label">↪ ${lang === "bn" ? "প্রস্তাবিত বিকল্প পথ (যানজট এড়াতে)" : "Recommended Detour (Avoid Congestion)"}</div>
        <div><strong>${escapeHtml(rw.detour[lang])}</strong></div>
        ${steps.length ? `<ol class="rw-modal-steps">${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ol>` : ""}
      </div>

      <div class="rw-modal-grid">
        <div class="rw-modal-kv"><span>${lang === "bn" ? "কাজের ধরণ" : "Work Type"}</span><strong>${escapeHtml(rw.workType[lang])}</strong></div>
        <div class="rw-modal-kv"><span>${lang === "bn" ? "বাস্তবায়নকারী সংস্থা" : "Agency"}</span><strong>${escapeHtml(rw.agency[lang])}</strong></div>
        <div class="rw-modal-kv"><span>${lang === "bn" ? "কার্যকর সময়সূচি" : "Active Hours"}</span><strong>${escapeHtml(rw.hours[lang])}</strong></div>
        <div class="rw-modal-kv"><span>${lang === "bn" ? "সময়কাল (শুরু – সম্ভাব্য সমাপ্তি)" : "Timeline (Start – Est. End)"}</span><strong>${escapeHtml(rw.startDate[lang])} → ${escapeHtml(rw.endDate[lang])}</strong></div>
        <div class="rw-modal-kv"><span>${lang === "bn" ? "প্রভাবিত যানবাহন" : "Affected Traffic"}</span><strong>${escapeHtml(rw.affectedVehicles[lang])}</strong></div>
        <div class="rw-modal-kv"><span>${lang === "bn" ? "অনুমতি / প্রজেক্ট রেফারেন্স" : "Permit / Work Ref"}</span><strong>${escapeHtml(rw.permitRef)}</strong></div>
      </div>

      <div class="rw-progress-wrap" style="margin-bottom:14px">
        <div class="rw-progress-head">
          <span>${lang === "bn" ? "নির্মাণ কাজের অগ্রগতি" : "Construction Progress"}</span>
          <strong>${rw.progress}%</strong>
        </div>
        <div class="rw-progress-bar"><div class="rw-progress-fill" style="width:${Math.min(100, Math.max(0, rw.progress))}%"></div></div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a href="${escapeHtml(sanitizeHref(mapsUrl))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">📍 ${lang === "bn" ? "গুগল ম্যাপে অবস্থান দেখুন ↗" : "View Segment on Google Maps ↗"}</a>
        <a href="${escapeHtml(sanitizeHref(safeTel))}" class="btn btn-secondary btn-sm">☎ ${lang === "bn" ? "আঞ্চলিক প্রকৌশল অফিস" : "Zone Engineering Desk"} (${escapeHtml(rw.contactPhone)})</a>
        <a href="tel:16106" class="btn btn-secondary btn-sm">☎ ${lang === "bn" ? "হটলাইন ১৬১০৬" : "Hotline 16106"}</a>
      </div>
    `;
    modal.classList.add("open");
  }

  function renderRoadWorks(targetEl) {
    const listEl = targetEl || document.getElementById("road-works-list");
    const kpiEl = document.getElementById("road-works-kpis");
    const zoneSel = document.getElementById("rw-zone-select");
    const searchIn = document.getElementById("rw-search-input");
    const expandHost = document.getElementById("rw-expand-host");
    if (!listEl || !DATA.roadWorks) return;

    const lang = state.lang;
    const allItems = DATA.roadWorks;
    const counts = {
      all: allItems.length,
      closed: allItems.filter((r) => r.severity === "closed").length,
      partial: allItems.filter((r) => r.severity === "partial").length,
      night: allItems.filter((r) => r.severity === "night").length
    };

    document.querySelectorAll("[data-rw-view]").forEach((btn) => {
      const isAct = btn.getAttribute("data-rw-view") === state.roadWorkView;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-pressed", String(isAct));
      if (!btn.dataset.rwViewBound) {
        btn.dataset.rwViewBound = "1";
        btn.addEventListener("click", () => {
          state.roadWorkView = btn.getAttribute("data-rw-view");
          renderRoadWorks(listEl);
        });
      }
    });

    if (kpiEl) {
      const pills = [
        { key: "all", cls: "sev-all", label: t("rw_filter_all"), count: counts.all },
        { key: "closed", cls: "sev-closed", label: t("rw_filter_closed"), count: counts.closed },
        { key: "partial", cls: "sev-partial", label: t("rw_filter_partial"), count: counts.partial },
        { key: "night", cls: "sev-night", label: t("rw_filter_night"), count: counts.night }
      ];
      kpiEl.innerHTML = pills.map((p) => `
        <button type="button" class="rw-kpi-btn ${p.cls} ${state.roadWorkSeverity === p.key ? "active" : ""}" data-rw-sev="${p.key}" aria-pressed="${state.roadWorkSeverity === p.key}">
          <span class="rw-kpi-meta"><span class="rw-kpi-label">${escapeHtml(p.label)}</span></span>
          <span class="rw-kpi-count">${p.count}</span>
        </button>
      `).join("");

      kpiEl.querySelectorAll("[data-rw-sev]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.roadWorkSeverity = btn.getAttribute("data-rw-sev");
          renderRoadWorks(listEl);
        });
      });
    }

    if (zoneSel) {
      const prevVal = state.roadWorkZone || "all";
      zoneSel.innerHTML = `<option value="all">${escapeHtml(t("rw_zone_all"))}</option>` +
        DATA.zones.map((z) => {
          const zCount = allItems.filter((r) => r.zoneId === z.id).length;
          return `<option value="${z.id}">${escapeHtml(z[lang])}${zCount ? ` (${zCount})` : ""}</option>`;
        }).join("");
      zoneSel.value = prevVal;
      if (!zoneSel.dataset.rwBound) {
        zoneSel.dataset.rwBound = "1";
        zoneSel.addEventListener("change", () => {
          state.roadWorkZone = zoneSel.value;
          renderRoadWorks(listEl);
        });
      }
    }

    if (searchIn && !searchIn.dataset.rwBound) {
      searchIn.dataset.rwBound = "1";
      searchIn.addEventListener("input", () => {
        state.roadWorkQuery = searchIn.value;
        renderRoadWorks(listEl);
      });
    }

    const q = (state.roadWorkQuery || "").trim();
    const tokenGroups = q ? getQueryTokenGroups(q) : [];

    const filtered = allItems.filter((rw) => {
      if (state.roadWorkSeverity !== "all" && rw.severity !== state.roadWorkSeverity) return false;
      if (state.roadWorkZone !== "all" && String(rw.zoneId) !== String(state.roadWorkZone)) return false;
      if (!q) return true;
      const z = DATA.zones.find((item) => item.id === rw.zoneId);
      const hay = normalizeSearchText(`${rw.road.bn} ${rw.road.en} ${rw.corridor.bn} ${rw.corridor.en} ${rw.detour.bn} ${rw.detour.en} ${rw.workType.bn} ${rw.workType.en} ${rw.agency.bn} ${rw.agency.en} ${rw.wardBn} ${rw.wardEn} ${z ? `${z.bn} ${z.en}` : ""} ${rw.keywords || ""}`);
      return tokenGroups.every((grp) => grp.some((v) => hay.includes(v)));
    });

    const isFiltered = Boolean(q || state.roadWorkSeverity !== "all" || state.roadWorkZone !== "all");
    const limit = (!isFiltered && !state.roadWorkExpanded && expandHost) ? 4 : filtered.length;
    const visible = filtered.slice(0, limit);

    if (expandHost) {
      if (!isFiltered && filtered.length > 4) {
        expandHost.innerHTML = `<button type="button" class="btn btn-secondary btn-sm" data-rw-expand>${state.roadWorkExpanded ? escapeHtml(t("rw_show_less")) : `${escapeHtml(t("rw_show_all"))} (${filtered.length})`}</button>`;
        const expBtn = expandHost.querySelector("[data-rw-expand]");
        if (expBtn) {
          expBtn.addEventListener("click", () => {
            state.roadWorkExpanded = !state.roadWorkExpanded;
            renderRoadWorks(listEl);
          });
        }
      } else {
        expandHost.innerHTML = "";
      }
    }

    if (!filtered.length) {
      listEl.className = "rw-compact-list";
      listEl.innerHTML = `
        <div class="search-empty-box">
          <strong>${lang === "bn" ? "এই ফিল্টারে কোনো সড়ক নির্মাণ সতর্কতা পাওয়া যায়নি।" : "No active road construction alerts match your current filter."}</strong>
          <p style="margin:6px 0 10px;font-size:0.84rem;color:var(--ink-600)">${lang === "bn" ? "এই অঞ্চলে বর্তমানে কোনো বড় সড়ক বন্ধ নেই—সকল সড়ক দেখতে ফিল্টার রিসেট করুন।" : "Good news — no major road closures reported for this selection. Reset filters to view all active corridors."}</p>
          <button type="button" class="btn btn-secondary btn-sm" data-rw-reset>${lang === "bn" ? "সকল সড়ক দেখুন" : "Show All Active Roads"}</button>
        </div>
      `;
      const resetBtn = listEl.querySelector("[data-rw-reset]");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          state.roadWorkSeverity = "all";
          state.roadWorkZone = "all";
          state.roadWorkQuery = "";
          if (searchIn) searchIn.value = "";
          renderRoadWorks(listEl);
        });
      }
      return;
    }

    const isCompact = state.roadWorkView === "compact" && Boolean(document.querySelector("[data-rw-view]"));
    listEl.className = isCompact ? "rw-compact-list" : "rw-cards-grid";

    if (isCompact) {
      listEl.innerHTML = visible.map((rw) => {
        const z = DATA.zones.find((item) => item.id === rw.zoneId) || DATA.zones[0];
        const sevText = rw.severity === "closed"
          ? (lang === "bn" ? "বন্ধ · এড়িয়ে চলুন" : "Closed · Avoid")
          : rw.severity === "partial"
            ? (lang === "bn" ? "আংশিক বন্ধ" : "Lane Closure")
            : (lang === "bn" ? "রাতের কাজ" : "Night Work");
        const roadHtml = q ? highlightText(rw.road[lang], q) : escapeHtml(rw.road[lang]);
        const detourHtml = q ? highlightText(rw.detour[lang], q) : escapeHtml(rw.detour[lang]);

        return `
          <article class="rw-compact-row sev-${escapeHtml(rw.severity)}" data-rw-card="${escapeHtml(rw.id)}">
            <div class="rw-compact-main">
              <div class="rw-compact-meta">
                <span class="rw-sev-badge ${escapeHtml(rw.severity)}">${escapeHtml(sevText)}</span>
                <span class="rw-delay-pill">${escapeHtml(rw.delay[lang])}</span>
                <span>${escapeHtml(z[lang])} (${escapeHtml(lang === "bn" ? rw.wardBn : rw.wardEn)})</span>
              </div>
              <div class="rw-compact-title">${roadHtml}</div>
            </div>
            <div class="rw-compact-detour">
              <strong style="color:var(--brand-700)">↪ ${lang === "bn" ? "বিকল্প পথ:" : "Detour:"}</strong> ${detourHtml}
            </div>
            <div class="rw-compact-actions">
              <button type="button" class="rw-action-btn primary" data-rw-detail="${escapeHtml(rw.id)}">${lang === "bn" ? "বিস্তারিত" : "Details"}</button>
              <button type="button" class="rw-action-btn" data-rw-map="${rw.zoneId}">${lang === "bn" ? "ম্যাপ" : "Map"}</button>
            </div>
          </article>
        `;
      }).join("");
    } else {
      listEl.innerHTML = visible.map((rw) => {
        const z = DATA.zones.find((item) => item.id === rw.zoneId) || DATA.zones[0];
        const sevText = rw.severity === "closed"
          ? (lang === "bn" ? "সম্পূর্ণ বন্ধ · এড়িয়ে চলুন" : "FULL CLOSURE · AVOID")
          : rw.severity === "partial"
            ? (lang === "bn" ? "আংশিক বন্ধ · তীব্র যানজট" : "LANE CLOSURE · DELAY")
            : (lang === "bn" ? "রাতের কাজ (১১টা–৫টা)" : "NIGHT WORK ONLY");
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rw.road.en + " Dhaka Bangladesh")}`;
        const roadHtml = q ? highlightText(rw.road[lang], q) : escapeHtml(rw.road[lang]);
        const detourHtml = q ? highlightText(rw.detour[lang], q) : escapeHtml(rw.detour[lang]);

        return `
          <article class="rw-card sev-${escapeHtml(rw.severity)}" data-rw-card="${escapeHtml(rw.id)}">
            <div class="rw-card-top">
              <span class="rw-sev-badge ${escapeHtml(rw.severity)}">${escapeHtml(sevText)}</span>
              <span class="rw-delay-pill">${escapeHtml(rw.delay[lang])}</span>
            </div>

            <h3 class="rw-road-name">${roadHtml}</h3>

            <div class="rw-meta-line">
              <span>${escapeHtml(z[lang])} (${escapeHtml(lang === "bn" ? rw.wardBn : rw.wardEn)})</span>
              <span>· ${escapeHtml(rw.workType[lang])}</span>
              <span>· ${escapeHtml(rw.agency[lang])}</span>
            </div>

            <div class="rw-detour-box">
              <div class="rw-detour-label">↪ ${lang === "bn" ? "বিকল্প পথ (যানজট এড়াতে)" : "Recommended Detour (Avoid Jam)"}</div>
              <div>${detourHtml}</div>
            </div>

            <div class="rw-progress-wrap">
              <div class="rw-progress-head">
                <span>${escapeHtml(rw.hours[lang])} · ${lang === "bn" ? "সম্ভাব্য সমাপ্তি:" : "Est. End:"} ${escapeHtml(rw.endDate[lang])}</span>
                <strong>${rw.progress}%</strong>
              </div>
              <div class="rw-progress-bar" role="progressbar" aria-valuenow="${rw.progress}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(rw.road[lang])}">
                <div class="rw-progress-fill" style="width:${Math.min(100, Math.max(0, rw.progress))}%"></div>
              </div>
            </div>

            <div class="rw-card-actions">
              <button type="button" class="rw-action-btn primary" data-rw-detail="${escapeHtml(rw.id)}">${lang === "bn" ? "বিস্তারিত ও ধাপ" : "Full Advisory"}</button>
              <button type="button" class="rw-action-btn" data-rw-map="${rw.zoneId}">${lang === "bn" ? "মানচিত্রে দেখুন" : "Show on Map"}</button>
              <a href="${escapeHtml(sanitizeHref(mapsUrl))}" target="_blank" rel="noopener noreferrer" class="rw-action-btn">${lang === "bn" ? "ম্যাপস ↗" : "Maps ↗"}</a>
            </div>
          </article>
        `;
      }).join("");
    }

    listEl.querySelectorAll("[data-rw-detail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-rw-detail");
        const rw = allItems.find((r) => r.id === id);
        if (rw) openRoadWorkModal(rw);
      });
    });

    listEl.querySelectorAll("[data-rw-map]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const zid = btn.getAttribute("data-rw-map");
        const zSel = document.getElementById("zone-select");
        if (zSel) {
          state.zoneAreaQuery = "";
          const areaIn = document.getElementById("zone-area-input");
          if (areaIn) areaIn.value = "";
          zSel.value = String(zid);
          renderZoneFinder();
          renderAdminMap();
        }
        const mapEl = document.getElementById("dncc-map") || document.getElementById("admin-map-host");
        if (mapEl) mapEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function renderMyAreaSelect() {
    const sel = document.getElementById("my-area-select");
    if (!sel) return;
    const lang = state.lang;
    sel.innerHTML = `<option value="all">${escapeHtml(t("my_area_all"))}</option>` +
      DATA.zones.map((z) => `<option value="${z.id}">${escapeHtml(z[lang])}</option>`).join("");
    sel.value = state.myAreaZone || "all";
    if (!sel.dataset.myAreaBound) {
      sel.dataset.myAreaBound = "1";
      sel.addEventListener("change", () => {
        state.myAreaZone = sel.value;
        try { localStorage.setItem("dncc_my_area", sel.value); } catch {}
        state.roadWorkZone = sel.value;
        renderRoadWorks();
        if (sel.value !== "all") {
          const zSel = document.getElementById("zone-select");
          if (zSel) {
            state.zoneAreaQuery = "";
            zSel.value = sel.value;
            renderZoneFinder();
            renderAdminMap();
          }
        }
      });
    }
  }

  function applyGovTab(tabName) {
    state.govTab = tabName || "leaders";
    document.querySelectorAll("[data-gov-tab]").forEach((btn) => {
      const act = btn.getAttribute("data-gov-tab") === state.govTab;
      btn.classList.toggle("active", act);
      btn.setAttribute("aria-selected", String(act));
    });
    document.querySelectorAll("[data-gov-pane]").forEach((pane) => {
      pane.classList.toggle("active", pane.getAttribute("data-gov-pane") === state.govTab);
    });
  }

  function setupFluentControls() {
    // Compact Aa Accessibility popover
    const a11yBtn = document.getElementById("btn-a11y-menu");
    const a11yPop = document.getElementById("a11y-popover");
    if (a11yBtn && a11yPop && !a11yBtn.dataset.bound) {
      a11yBtn.dataset.bound = "1";
      a11yBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = a11yPop.classList.toggle("open");
        a11yBtn.setAttribute("aria-expanded", String(open));
      });
      document.addEventListener("click", (e) => {
        if (!e.target.closest(".a11y-menu-wrap")) {
          a11yPop.classList.remove("open");
          a11yBtn.setAttribute("aria-expanded", "false");
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          a11yPop.classList.remove("open");
          a11yBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    // Tabbed Governance section
    document.querySelectorAll("[data-gov-tab]").forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", () => applyGovTab(btn.getAttribute("data-gov-tab")));
    });
    applyGovTab(state.govTab);

    // Auto-switch governance tab if hash points to a sub-pane
    const syncGovHash = () => {
      const h = (window.location.hash || "").replace("#", "");
      if (h === "directory") applyGovTab("directory");
      else if (h === "victory-campaign" || h === "gallery") applyGovTab("campaigns");
    };
    syncGovHash();
    window.addEventListener("hashchange", syncGovHash);
  }

  function renderDepartmentsAndDashboards(targetEl) {
    const host = targetEl || document.getElementById("dncc-depts-host");
    if (!host) return;
    const lang = state.lang;
    const depts = DATA.departments || [];
    const boards = DATA.dnccDashboards || [];

    host.innerHTML = `
      <div style="margin-bottom:20px">
        <h3 style="margin:0 0 10px;font-size:1.05rem;color:var(--brand-900)">${lang === "bn" ? "ডিএনসিসি'র সকল ১৯টি অফিশিয়াল বিভাগ ও দপ্তর" : "All 19 Official DNCC Departments & Offices"}</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px">
          ${depts.map((d, i) => `
            <div style="padding:10px 12px;border-radius:10px;background:var(--surface-subtle);border:1px solid var(--border-subtle);font-size:0.84rem;font-weight:600;color:var(--ink-800);display:flex;align-items:center;gap:8px">
              <span style="width:22px;height:22px;border-radius:50%;background:var(--brand-50);color:var(--brand-700);font-size:0.72rem;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0">${i + 1}</span>
              <span>${escapeHtml(d[lang])}</span>
            </div>
          `).join("")}
        </div>
      </div>

      <div>
        <h3 style="margin:0 0 10px;font-size:1.05rem;color:var(--brand-900)">${lang === "bn" ? "লাইভ ডিএনসিসি ড্যাশবোর্ড ও বিশেষায়িত পোর্টালসমূহ" : "Live DNCC Dashboards, Apps & Specialized Portals"}</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px">
          ${boards.map((b) => {
            const safeUrl = sanitizeHref(b.href);
            const isExt = safeUrl.startsWith("https://");
            return `
              <a href="${escapeHtml(safeUrl)}"${isExt ? ' target="_blank" rel="noopener noreferrer"' : ""} style="padding:12px 14px;border-radius:12px;background:var(--surface-card);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:6px;transition:border-color 0.15s ease">
                <span class="status-pill status-online" style="align-self:flex-start">${escapeHtml(lang === "bn" ? b.tagBn : b.tagEn)}</span>
                <strong style="font-size:0.88rem;color:var(--ink-900);line-height:1.35">${escapeHtml(b[lang])}</strong>
                <span style="font-size:0.78rem;font-weight:700;color:var(--brand-700)">${isExt ? (lang === "bn" ? "অফিশিয়াল পোর্টাল খুলুন ↗" : "Open Official Portal ↗") : (lang === "bn" ? "বিস্তারিত দেখুন →" : "View Details →")}</span>
              </a>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function renderAll() {
    applyAccessibility();
    applyTranslations();
    renderServicesGrid();
    renderNotices();
    renderZoneFinder();
    renderLeaders();
    renderDirectoryBoxes();
    renderDepartmentsAndDashboards();
    renderSidebarLeaders();
    renderSidebarWidgets();
    renderVictoryCampaign();
    renderGalleryCarousel();
    renderAdminMap();
    renderRoadWorks();
    renderMyAreaSelect();
    renderHotlines();
    renderInnerHub();
    const awModal = document.getElementById("animal-welfare-modal");
    const awModalBody = document.getElementById("animal-welfare-modal-body");
    if (awModal && awModalBody && awModal.classList.contains("open")) {
      renderAnimalComplaintBox(awModalBody, { inModal: true });
    }
    activeSearchRefreshers.forEach((fn) => fn());
  }

  function setupCitizenLogin() {
    const loginForm = document.getElementById("citizen-login-form");
    if (!loginForm) return;
    let attempts = 0;

    document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-auth-tab]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const isHolding = btn.getAttribute("data-auth-tab") === "holding";
        const lbl = document.getElementById("id-field-label");
        const idIn = document.getElementById("citizen-id");
        if (lbl) {
          lbl.textContent = isHolding
            ? "হোল্ডিং নম্বর বা ট্রেড লাইসেন্স নম্বর (Holding / License ID)"
            : "জাতীয় পরিচয়পত্র (NID) বা মোবাইল নম্বর";
        }
        if (idIn) {
          idIn.placeholder = isHolding
            ? "e.g. DNCC-Z1-45210 / TRAD-DNCC-00912"
            : "017XX-XXXXXX / 10 or 17 digit NID";
        }
      });
    });

    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const idEl = document.getElementById("citizen-id");
      const passEl = document.getElementById("citizen-pass");
      const fb = document.getElementById("login-feedback");
      if (!fb) return;

      attempts++;
      if (attempts > 5) {
        fb.textContent = "⚠️ অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।";
        fb.classList.add("show");
        return;
      }

      const idVal = sanitizeQueryParam(idEl ? idEl.value : "", 32);
      const passVal = passEl ? passEl.value : "";
      if (idVal.length < 5 || passVal.length < 6) {
        fb.textContent = "অনুগ্রহ করে সঠিক NID/মোবাইল নম্বর এবং কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড বা ওটিপি দিন।";
        fb.classList.add("show");
        return;
      }

      // Immediately clear sensitive field from memory/DOM before redirect
      if (passEl) passEl.value = "";
      fb.textContent = "✓ ডেমো ভেরিফিকেশন সফল (কোনো তথ্য সংরক্ষণ করা হয়নি)! ই-রেভিনিউ পোর্টালে নিয়ে যাওয়া হচ্ছে...";
      fb.classList.add("show");
      setTimeout(() => { window.location.href = "services.html"; }, 1000);
    });
  }

  /* ================= GLOBAL EVENT LISTENERS ================= */
  document.addEventListener("DOMContentLoaded", () => {
    renderAll();
    setupFluentControls();
    setupSmartSearch();
    setupEstimatorAndTracker();
    setupCitizenLogin();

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
    if (zSel) zSel.addEventListener("change", () => {
      renderZoneFinder();
      renderAdminMap();
    });

    // News "All" button switches notice board to news tab
    const newsAllBtn = document.getElementById("btn-news-all");
    if (newsAllBtn) {
      newsAllBtn.addEventListener("click", () => {
        state.noticeTab = "news";
        renderNotices();
      });
    }

    // Leader details modal close
    const leaderModal = document.getElementById("leader-detail-modal");
    const closeLeaderBtn = document.getElementById("btn-close-leader-modal");
    if (closeLeaderBtn && leaderModal) {
      closeLeaderBtn.addEventListener("click", () => leaderModal.classList.remove("open"));
    }
    if (leaderModal) {
      leaderModal.addEventListener("click", (e) => {
        if (e.target === leaderModal) leaderModal.classList.remove("open");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") leaderModal.classList.remove("open");
      });
    }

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

  // Expose live production engine for the DNCC Citizen App & QA Test Lab (app.html)
  window.DNCC_ENGINE = {
    getState: () => state,
    setLang: (lang) => {
      state.lang = lang === "en" ? "en" : "bn";
      localStorage.setItem("dncc_lang", state.lang);
      renderAll();
      setupEstimatorAndTracker();
    },
    search: (rawQuery) => {
      const t0 = performance.now();
      const val = String(rawQuery || "").trim();
      const index = buildUnifiedIndex();
      const tokenGroups = getQueryTokenGroups(val);
      const trackCode = detectTrackingQuery(val);
      const dsccHit = detectDsccArea(val);
      const scored = [];
      if (val) {
        for (const entry of index) {
          const sc = scoreSearchEntry(entry, val, tokenGroups);
          if (sc > 0) scored.push({ entry, sc });
        }
        scored.sort((a, b) => b.sc - a.sc);
      }
      const counts = { all: scored.length, roadwork: 0, service: 0, zone: 0, hotline: 0, facility: 0, notice: 0, charter: 0 };
      scored.forEach((s) => { counts[s.entry.domain] = (counts[s.entry.domain] || 0) + 1; });
      return {
        items: scored.map((s) => s.entry),
        counts,
        trackCode,
        dsccHit,
        elapsedMs: +(performance.now() - t0).toFixed(2)
      };
    },
    buildUnifiedIndex,
    detectTrackingQuery,
    detectDsccArea,
    normalizeSearchText,
    getQueryTokenGroups,
    highlightText,
    escapeHtml,
    sanitizeHref,
    wipeAllLocalPrivacyData,
    mountUnifiedSearch,
    renderAnimalComplaintBox,
    renderTrackerStatus,
    renderZoneFinder,
    renderNotices,
    renderSlaTable,
    renderAllHotlinesModal,
    renderDirectoryBoxes,
    renderDepartmentsAndDashboards,
    renderSidebarLeaders,
    renderSidebarWidgets,
    renderVictoryCampaign,
    renderGalleryCarousel,
    renderAdminMap,
    renderRoadWorks,
    openRoadWorkModal,
    getRecentSearches,
    onRender: (cb) => {
      if (typeof cb === "function") activeSearchRefreshers.push(cb);
    }
  };
})();

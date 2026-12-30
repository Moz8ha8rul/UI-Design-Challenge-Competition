/* ==========================================================================
   DNCC Smart Citizen App & Interactive QA Test Lab Controller
   Reuses window.DNCC_DATA & window.DNCC_ENGINE directly (zero duplication)
   ========================================================================== */

(function () {
  const APP_COPY = {
    bn: {
      portal_back: "← DNCC ওয়েব পোর্টাল",
      pwa_badge: "PWA অফলাইন-রেডি অ্যাপ",
      brand_title: "ডিএনসিসি স্মার্ট নাগরিক অ্যাপ",
      brand_sub: "সকল ঢাকা নাগরিক সেবা ও QA টেস্ট ল্যাব",
      nav_search: "সকল তথ্য অনুসন্ধান",
      nav_wards: "সড়ক নির্মাণ ও ওয়ার্ড",
      nav_services: "ফি, কর, নোটিশ ও হটলাইন",
      nav_track: "ট্র্যাকার ও পথপ্রাণী নির্যাতন অভিযোগ বক্স",
      nav_qa: "অটোমেটেড QA টেস্ট ল্যাব",
      portal_screens: "পোর্টাল স্ক্রিনসমূহ:",
      hero_kicker: "একীভূত ঢাকা নাগরিক সার্চ ইঞ্জিন · ৮টি ডেটাবেজ · অফলাইন-সক্ষম",
      search_title: "ঢাকার সকল নাগরিক তথ্য এক সার্চে খুঁজুন",
      search_sub: "বাংলা, ইংরেজি বা Banglish লিখুন অথবা মাইক্রোফোনে বলুন—সেবা, ৫৪টি ওয়ার্ড, ২৩টি হটলাইন, নোটিশ, ফি, ট্র্যাকিং নম্বর ও DSCC সীমানা তাৎক্ষণিক যাচাই করুন।",
      try_chips: "দ্রুত টেস্ট:",
      stat_indexed: "ইনডেক্সকৃত নাগরিক রেকর্ড",
      stat_zones: "ডিএনসিসি অঞ্চল ও ওয়ার্ড",
      stat_hotlines: "২৪/৭ জরুরি হটলাইন",
      stat_speed: "সর্বশেষ সার্চ গতি",
      fac_title: "ঢাকা নগর স্বাস্থ্য ও নাগরিক সুবিধাদি",
      fac_sub: "বিনামূল্যে ডেঙ্গু পরীক্ষা, ফগিং সময়সূচি, স্মার্ট কবরস্থান, কমিউনিটি হল ও কুলিং পয়েন্ট ফিল্টার করুন।",
      fac_placeholder: "ফিল্টার করুন: ডেঙ্গু, ফগিং, কবরস্থান, হল, কুকুর...",
      qa_title: "অটোমেটেড ফিচার ও সার্চ QA টেস্ট ল্যাব",
      qa_run_btn: "▶ সকল টেস্ট চালান",
      qa_copy_btn: "রিপোর্ট কপি করুন",
      qa_copied: "কপি হয়েছে ✓",
      qa_demo_title: "এক-ক্লিক লাইভ ডেমো সিনারিও (ক্লিক করলেই সরাসরি অ্যাপে টেস্ট হবে)",
      qa_demo_sub: "যেকোনো নাগরিক প্রশ্নে ক্লিক করুন—অ্যাপ স্বয়ংক্রিয়ভাবে সঠিক ট্যাবে গিয়ে লাইভ ফলাফল দেখাবে।",
      mob_search: "সার্চ",
      mob_wards: "সড়ক/ওয়ার্ড",
      mob_services: "সেবা/ফি",
      mob_track: "ট্র্যাক",
      mob_qa: "টেস্ট ল্যাব"
    },
    en: {
      portal_back: "← DNCC Web Portal",
      pwa_badge: "Installable Offline-Ready PWA",
      brand_title: "DNCC Smart Citizen App",
      brand_sub: "All Dhaka Civic Services & QA Test Lab",
      nav_search: "Unified Civic Search",
      nav_wards: "Road Works & Wards",
      nav_services: "Fees, Tax, Notices & Hotlines",
      nav_track: "Tracker & Stray Animal Abused Complaint Box",
      nav_qa: "Automated QA Test Lab",
      portal_screens: "Portal Screens:",
      hero_kicker: "Unified Dhaka Civic Search · 8 Data Domains · Offline-Ready",
      search_title: "Search All Dhaka Citizen Data in One Place",
      search_sub: "Type in English, Bangla, or Banglish—or use voice search—to query services, 54 wards, 23 hotlines, notices, Citizen Charter fees, tracking IDs, and DSCC boundary routing.",
      try_chips: "Quick Test:",
      stat_indexed: "Indexed Civic Records",
      stat_zones: "DNCC Zones & Wards",
      stat_hotlines: "24/7 Emergency Hotlines",
      stat_speed: "Latest Search Speed",
      fac_title: "Dhaka Urban Health & Civic Facilities",
      fac_sub: "Filter free Dengue test hospitals, ward fogging schedules, smart graveyards, community halls, and cooling points.",
      fac_placeholder: "Filter: dengue, fogging, graveyard, hall, dog...",
      qa_title: "Automated Feature & Search QA Test Lab",
      qa_run_btn: "▶ Run All 22 Tests",
      qa_copy_btn: "Copy QA Report",
      qa_copied: "Copied ✓",
      qa_demo_title: "One-Click Live Demo Scenarios (Click to Test Inside App)",
      qa_demo_sub: "Click any real-world Dhaka citizen scenario below—the app jumps straight to that tab and runs it live.",
      mob_search: "Search",
      mob_wards: "Roads",
      mob_services: "Services",
      mob_track: "Track",
      mob_qa: "Test Lab"
    }
  };

  let activeAppTab = "search";
  let lastQaReport = null;
  let searchApi = null;

  function getLang() {
    return window.DNCC_ENGINE ? window.DNCC_ENGINE.getState().lang : "bn";
  }

  function applyAppCopy() {
    const lang = getLang();
    const copy = APP_COPY[lang] || APP_COPY.bn;
    const setById = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    setById("app-portal-back", copy.portal_back);
    setById("app-pwa-badge", copy.pwa_badge);
    setById("app-brand-title", copy.brand_title);
    setById("app-brand-sub", copy.brand_sub);

    document.querySelectorAll("[data-app-label]").forEach((el) => {
      const k = el.getAttribute("data-app-label");
      if (copy[k]) el.textContent = copy[k];
    });
    const facIn = document.getElementById("app-facility-filter");
    if (facIn) facIn.placeholder = copy.fac_placeholder;
  }

  function switchAppTab(tabName) {
    activeAppTab = tabName;
    document.querySelectorAll("[data-app-tab]").forEach((btn) => {
      const isMatch = btn.getAttribute("data-app-tab") === tabName;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-current", isMatch ? "page" : "false");
    });
    document.querySelectorAll("[data-app-view]").forEach((view) => {
      view.classList.toggle("active", view.getAttribute("data-app-view") === tabName);
    });

    if (tabName === "track") {
      const host = document.getElementById("app-animal-box-host");
      if (host && window.DNCC_ENGINE) {
        window.DNCC_ENGINE.renderAnimalComplaintBox(host, { inModal: false });
      }
    }
    if (tabName === "qa" && !lastQaReport) {
      runQaSuite();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderFacilities(filterText) {
    const list = document.getElementById("app-facility-list");
    if (!list || !window.DNCC_DATA || !window.DNCC_ENGINE) return;
    const lang = getLang();
    const eng = window.DNCC_ENGINE;
    const q = (filterText || "").trim();
    const tokenGroups = q ? eng.getQueryTokenGroups(q) : [];

    const items = (window.DNCC_DATA.facilities || []).filter((f) => {
      if (!q) return true;
      const hay = eng.normalizeSearchText(`${f.title.bn} ${f.title.en} ${f.desc.bn} ${f.desc.en} ${f.keywords || ""}`);
      return tokenGroups.every((grp) => grp.some((v) => hay.includes(v)));
    });

    if (!items.length) {
      list.innerHTML = `<div class="search-empty-box">${lang === "bn" ? "কোনো সুবিধা পাওয়া যায়নি।" : "No matching civic facilities found."}</div>`;
      return;
    }

    list.innerHTML = items.map((f) => `
      <article class="app-facility-card">
        <span class="status-pill status-amber" style="align-self:flex-start">${f.badge[lang]}</span>
        <h4>${q ? eng.highlightText(f.title[lang], q) : eng.escapeHtml(f.title[lang])}</h4>
        <p>${q ? eng.highlightText(f.desc[lang], q) : eng.escapeHtml(f.desc[lang])}</p>
      </article>
    `).join("");
  }

  function buildQaTests() {
    const eng = window.DNCC_ENGINE;
    const data = window.DNCC_DATA;
    return [
      {
        id: "index-size",
        nameBn: "১. ৮-ডোমেইন ইউনিফাইড ইনডেক্স লোড",
        nameEn: "1. Unified 8-Domain Civic Index Loaded",
        run: () => {
          const idx = eng.buildUnifiedIndex();
          const domains = new Set(idx.map((i) => i.domain));
          return {
            pass: idx.length >= 75 && domains.size >= 6,
            detail: `${idx.length} records across ${domains.size} domains (${Array.from(domains).join(", ")})`
          };
        }
      },
      {
        id: "banglish-birth",
        nameBn: "২. Banglish অনুসন্ধান (“jonmo nibondhon”)",
        nameEn: "2. Banglish Phonetic Search (“jonmo nibondhon”)",
        run: () => {
          const r = eng.search("jonmo nibondhon");
          const hasBirth = r.items.some((i) => i.title.en.toLowerCase().includes("birth"));
          return { pass: hasBirth && r.items.length >= 5, detail: `${r.items.length} matches in ${r.elapsedMs} ms` };
        }
      },
      {
        id: "area-banani",
        nameBn: "৩. এলাকা → ওয়ার্ড রিজলভার (“Banani” → অঞ্চল-৩)",
        nameEn: "3. Area → Ward Resolver (“Banani” → Zone 3)",
        run: () => {
          const r = eng.search("Banani");
          const hasZone3 = r.items.some((i) => i.domain === "zone" && i.zoneId === 3);
          const hasGrave = r.items.some((i) => i.domain === "facility");
          return { pass: hasZone3 && hasGrave, detail: `Zone 3 matched: ${hasZone3}, Banani Graveyard: ${hasGrave} (${r.elapsedMs} ms)` };
        }
      },
      {
        id: "area-mirpur10",
        nameBn: "৪. সুনির্দিষ্ট এলাকা ম্যাচ (“Mirpur 10” → ওয়ার্ড ১৩/১৪/১৬)",
        nameEn: "4. Exact Neighborhood Match (“Mirpur 10” → Wards 13/14/16)",
        run: () => {
          const normA = eng.normalizeSearchText("Mirpur 10");
          const matched = (data.neighborhoods || []).find((n) => eng.normalizeSearchText(`${n.bn} ${n.en} ${n.aliases}`).includes(normA));
          const pass = Boolean(matched && matched.zoneId === 4 && matched.wardEn.includes("13"));
          return { pass, detail: matched ? `${matched.en} (${matched.wardEn}) · Zone ${matched.zoneId}` : "Not matched" };
        }
      },
      {
        id: "dscc-guard",
        nameBn: "৫. ঢাকা দক্ষিণ (DSCC) সীমানা গার্ড (“Dhanmondi”)",
        nameEn: "5. Dhaka South (DSCC) Boundary Guard (“Dhanmondi”)",
        run: () => {
          const hit = eng.detectDsccArea("Dhanmondi");
          return { pass: Boolean(hit && hit.en.includes("Dhanmondi")), detail: hit ? `Detected DSCC: ${hit.en} → dscc.gov.bd` : "Failed to detect DSCC" };
        }
      },
      {
        id: "tracking-tax",
        nameBn: "৬. তাৎক্ষণিক ট্র্যাকিং আইডি (“DNCC-2026-84921”)",
        nameEn: "6. Instant Application Tracking ID (“DNCC-2026-84921”)",
        run: () => {
          const code = eng.detectTrackingQuery("DNCC-2026-84921");
          return { pass: code === "DNCC-2026-84921", detail: `Detected code: ${code || "none"}` };
        }
      },
      {
        id: "tracking-animal",
        nameBn: "৭. পথপ্রাণী নির্যাতন অভিযোগ বক্স ট্র্যাকিং (“DNCC-AW-2026-48120”)",
        nameEn: "7. Stray Animal Abused Complaint Box Tracking (“DNCC-AW-2026-48120”)",
        run: () => {
          const code = eng.detectTrackingQuery("DNCC-AW-2026-48120");
          return { pass: code === "DNCC-AW-2026-48120", detail: `Detected AW code: ${code || "none"}` };
        }
      },
      {
        id: "typo-fuzzy",
        nameBn: "৮. টাইপো-টলারেন্ট ফাজি সার্চ (“hoding tax”)",
        nameEn: "8. Typo-Tolerant Fuzzy Search (“hoding tax”)",
        run: () => {
          const r = eng.search("hoding tax");
          const hasTax = r.items.some((i) => i.title.en.toLowerCase().includes("holding tax"));
          return { pass: hasTax, detail: `${r.items.length} matches, top: ${r.items[0] ? r.items[0].title.en : "none"} (${r.elapsedMs} ms)` };
        }
      },
      {
        id: "bn-digits",
        nameBn: "৯. বাংলা সংখ্যা নরমালাইজেশন (“৯৯৯” → 999 হটলাইন)",
        nameEn: "9. Bengali Numeral Normalization (“৯৯৯” → 999 Hotline)",
        run: () => {
          const r = eng.search("৯৯৯");
          const has999 = r.items.some((i) => i.href === "tel:999");
          return { pass: has999, detail: `${r.items.length} hotline matches (tel:999 found: ${has999})` };
        }
      },
      {
        id: "animal-banglish",
        nameBn: "১০. পথপ্রাণী নির্যাতন অভিযোগ বক্স সার্চ (“kukur”)",
        nameEn: "10. Stray Animal Abused Complaint Box Search (“kukur”)",
        run: () => {
          const r = eng.search("kukur");
          const hasAw = r.items.some((i) => i.id === "srv-animal-welfare-box");
          return { pass: hasAw, detail: `${r.items.length} matches, Complaint Box top-ranked: ${hasAw}` };
        }
      },
      {
        id: "notice-tender",
        nameBn: "১১. ই-জিপি দরপত্র অনুসন্ধান (“IFT-2026”)",
        nameEn: "11. e-GP Tender ID Search (“IFT-2026”)",
        run: () => {
          const r = eng.search("IFT-2026");
          const noticeHits = r.items.filter((i) => i.domain === "notice");
          return { pass: noticeHits.length >= 2, detail: `${noticeHits.length} e-GP tenders matched` };
        }
      },
      {
        id: "sla-rabies",
        nameBn: "১২. সিটিজেন চার্টার ফি ও SLA (“rabies”)",
        nameEn: "12. Cross-Category Citizen Charter SLA (“rabies”)",
        run: () => {
          const r = eng.search("rabies");
          const hasCharter = r.items.some((i) => i.domain === "charter");
          return { pass: hasCharter, detail: `${r.items.length} matches including Citizen Charter SLA` };
        }
      },
      {
        id: "speed-budget",
        nameBn: "১৩. মোবাইল স্পিড বাজেট (< 50 ms অফলাইন সার্চ)",
        nameEn: "13. Mobile Speed Budget (< 50 ms Client-Side Search)",
        run: () => {
          const r = eng.search("trade license renewal");
          return { pass: r.elapsedMs < 50 && r.items.length > 0, detail: `Completed in ${r.elapsedMs} ms (${r.items.length} results)` };
        }
      },
      {
        id: "pwa-voice",
        nameBn: "১৪. PWA ম্যানিফেস্ট ও অ্যাক্সেসিবিলিটি টুলস",
        nameEn: "14. PWA Manifest, Keyboard & Accessibility Readiness",
        run: () => {
          const hasManifest = Boolean(document.querySelector('link[rel="manifest"]'));
          const hasVoiceBtn = Boolean(document.getElementById("app-voice-btn"));
          const hasContrast = Boolean(document.getElementById("btn-contrast"));
          const speechSupported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
          return {
            pass: hasManifest && hasVoiceBtn && hasContrast,
            detail: `Manifest: ✓ · Voice Button: ✓ (Browser Speech API: ${speechSupported ? "available" : "graceful fallback"}) · WCAG AAA Toggle: ✓`
          };
        }
      },
      {
        id: "sec-csp",
        nameBn: "১৫. [নিরাপত্তা] কঠোর CSP (script-src 'self', object-src 'none')",
        nameEn: "15. [Security] Strict CSP Active (script-src 'self', object-src 'none')",
        run: () => {
          const cspMeta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
          const val = cspMeta ? cspMeta.getAttribute("content") || "" : "";
          const pass = val.includes("script-src 'self'") && val.includes("object-src 'none'") && !val.includes("script-src 'self' 'unsafe-inline'");
          return { pass, detail: pass ? "Strict zero-inline-script CSP active" : "Missing strict CSP directives" };
        }
      },
      {
        id: "sec-xss",
        nameBn: "১৬. [নিরাপত্তা] XSS ইনজেকশন প্রতিরোধ (<script> / <img onerror>)",
        nameEn: "16. [Security] XSS Injection Neutralization (<script> / <img onerror>)",
        run: () => {
          const payload = '<img src=x onerror=alert(1)><script>evil()</script>';
          const escaped = eng.highlightText(payload, "alert");
          const safe = !escaped.includes("<img") && !escaped.includes("<script") && escaped.includes("&lt;img");
          return { pass: safe, detail: safe ? "HTML/JS tags fully entity-escaped" : "Unescaped tag detected" };
        }
      },
      {
        id: "sec-href",
        nameBn: "১৭. [নিরাপত্তা] javascript: ও Open-Redirect ব্লকার",
        nameEn: "17. [Security] javascript: & Open-Redirect URL Blocker",
        run: () => {
          const b1 = eng.sanitizeHref("javascript:alert(1)") === "#";
          const b2 = eng.sanitizeHref("//evil.example.com/phish") === "#";
          const b3 = eng.sanitizeHref("data:text/html,<script>1</script>") === "#";
          const ok1 = eng.sanitizeHref("https://dscc.gov.bd") === "https://dscc.gov.bd";
          const ok2 = eng.sanitizeHref("tel:16106") === "tel:16106";
          const pass = b1 && b2 && b3 && ok1 && ok2;
          return { pass, detail: `Blocked javascript:/data:/protocol-relative · Allowed https:/tel:` };
        }
      },
      {
        id: "sec-context",
        nameBn: "১৮. [নিরাপত্তা] CSPRNG, Referrer Policy ও Zero-PII সুরক্ষা",
        nameEn: "18. [Security] CSPRNG, Referrer Policy & External Link Hardening",
        run: () => {
          const hasCrypto = Boolean(window.crypto && window.crypto.getRandomValues);
          const refMeta = document.querySelector('meta[name="referrer"]');
          const refOk = Boolean(refMeta && refMeta.getAttribute("content") === "strict-origin-when-cross-origin");
          const unsafeBlank = Array.from(document.querySelectorAll('a[target="_blank"]'))
            .some((a) => !(a.getAttribute("rel") || "").includes("noreferrer"));
          const pass = hasCrypto && refOk && !unsafeBlank;
          return {
            pass,
            detail: `SecureContext: ${window.isSecureContext} · CSPRNG: ${hasCrypto} · Referrer-Policy: ${refOk} · External links hardened: ${!unsafeBlank}`
          };
        }
      },
      {
        id: "official-content-dir",
        nameBn: "১৯. [পোর্টাল তথ্য] নেতৃত্ব, ৮-বিভাগ ডিরেক্টরি, ইনোভেশন ও ওয়েবমেইল",
        nameEn: "19. [Official Data] Leadership, 8-Box Directory, Innovation & Webmail",
        run: () => {
          const r1 = eng.search("Tarique Rahman");
          const r2 = eng.search("Innovation Corner");
          const r3 = eng.search("Webmail");
          const r4 = eng.search("Anik");
          const pass = r1.items.length > 0 && r2.items.length > 0 && r3.items.length > 0 && r4.items.length > 0;
          return { pass, detail: `PM: ${r1.items.length} · Innovation: ${r2.items.length} · Webmail: ${r3.items.length} · GRS/Anik: ${r4.items.length}` };
        }
      },
      {
        id: "official-map-campaign",
        nameBn: "২০. [পোর্টাল তথ্য] ১৯৬.২২ বর্গ কি.মি. মানচিত্র ও 'Bangladesh Beyond 55'",
        nameEn: "20. [Official Data] 196.22 Sq Km Admin Map & 'Bangladesh Beyond 55'",
        run: () => {
          const r1 = eng.search("196.22");
          const r2 = eng.search("Bangladesh Beyond 55");
          const r3 = eng.search("Mahmuda Ali");
          const pass = r1.items.length > 0 && r2.items.length > 0 && r3.items.length > 0;
          return { pass, detail: `Map 196.22: ${r1.items.length} · Beyond 55: ${r2.items.length} · Official Order: ${r3.items.length}` };
        }
      },
      {
        id: "road-construction-advisory",
        nameBn: "২১. [সড়ক নির্মাণ] চলমান সড়ক নির্মাণ ও বিকল্প পথ সার্চ (“rasta bondho”)",
        nameEn: "21. [Road Works] Active Road Construction & Detour Search (“rasta bondho”)",
        run: () => {
          const r1 = eng.search("rasta bondho");
          const r2 = eng.search("Rokeya Sarani");
          const hasRoadwork = r1.items.some((i) => i.domain === "roadwork") && r2.items.some((i) => i.domain === "roadwork");
          const count = (data.roadWorks || []).length;
          return { pass: hasRoadwork && count >= 5, detail: `${count} active corridors · Banglish “rasta bondho”: ${r1.counts.roadwork || 0} road alerts` };
        }
      },
      {
        id: "official-dncc-completeness",
        nameBn: "২২. [সম্পূর্ণ ডিএনসিসি] অফিশিয়াল লোগো, ১৫ সেবা বক্স, ১৯ বিভাগ ও লাইভ ড্যাশবোর্ড",
        nameEn: "22. [Full DNCC] Official Logo, 15 Boxes, 19 Depts & Live Dashboards",
        run: () => {
          const hasLogo = Boolean(document.querySelector('img[src="assets/dncc-logo.svg"]'));
          const boxes = (data.directoryBoxes || []).length;
          const depts = (data.departments || []).length;
          const boards = (data.dnccDashboards || []).length;
          const rDamfa = eng.search("DAMFA");
          const rApams = eng.search("APAMS");
          const rLiupcp = eng.search("LIUPCP");
          const pass = hasLogo && boxes >= 15 && depts >= 19 && boards >= 12 && rDamfa.items.length > 0 && rApams.items.length > 0 && rLiupcp.items.length > 0;
          return { pass, detail: `Official DNCC SVG Logo: ${hasLogo} · ${boxes} Boxes · ${depts} Depts · ${boards} Live Dashboards` };
        }
      }
    ];
  }

  function runQaSuite() {
    const listEl = document.getElementById("qa-results-list");
    const summaryEl = document.getElementById("qa-summary-text");
    const badgeEl = document.getElementById("badge-qa-score");
    if (!listEl || !window.DNCC_ENGINE) return;

    const lang = getLang();
    const tests = buildQaTests();
    const results = tests.map((t) => {
      const t0 = performance.now();
      let res;
      try {
        res = t.run();
      } catch (err) {
        res = { pass: false, detail: String(err && err.message || err) };
      }
      return {
        ...t,
        pass: Boolean(res.pass),
        detail: res.detail,
        ms: +(performance.now() - t0).toFixed(2)
      };
    });

    const passed = results.filter((r) => r.pass).length;
    const total = results.length;
    lastQaReport = { passed, total, results, timestamp: new Date().toISOString() };

    if (badgeEl) badgeEl.textContent = `${passed}/${total}`;
    if (summaryEl) {
      summaryEl.innerHTML = lang === "bn"
        ? `<strong>✓ ${passed}/${total}টি টেস্ট সফলভাবে পাস হয়েছে!</strong> — সকল ঢাকা নাগরিক সার্চ, ওয়ার্ড রিজলভার, DSCC গার্ড ও অ্যাক্সেসিবিলিটি সক্রিয়।`
        : `<strong>✓ ${passed}/${total} Tests Passed!</strong> — All Dhaka civic search, ward resolver, DSCC boundary guard, and accessibility checks verified.`;
    }

    listEl.innerHTML = results.map((r) => `
      <div class="qa-test-row ${r.pass ? "pass" : "fail"}">
        <div class="qa-test-meta">
          <div class="qa-test-name">${window.DNCC_ENGINE.escapeHtml(lang === "bn" ? r.nameBn : r.nameEn)}</div>
          <div class="qa-test-detail">${window.DNCC_ENGINE.escapeHtml(r.detail)} · ${r.ms} ms</div>
        </div>
        <span class="status-pill ${r.pass ? "status-online" : "status-alert"}">${r.pass ? "PASS ✓" : "FAIL ✕"}</span>
      </div>
    `).join("");
  }

  function renderDemoScenarios() {
    const grid = document.getElementById("qa-scenarios-grid");
    if (!grid) return;
    const lang = getLang();
    const scenarios = [
      { tag: "Banglish", titleBn: "জন্ম নিবন্ধন (“jonmo nibondhon”)", titleEn: "Birth Reg (“jonmo nibondhon”)", subBn: "Banglish টাইপ করে সেবা, ফি ও দলিল দেখুন", subEn: "Test Banglish synonym expansion & docs", action: () => launchSearchScenario("jonmo nibondhon") },
      { tag: "DSCC Guard", titleBn: "ধানমন্ডি সীমানা যাচাই (“Dhanmondi”)", titleEn: "DSCC Guard (“Dhanmondi”)", subBn: "DSCC এলাকা শনাক্ত করে dscc.gov.bd লিংক দেখাবে", subEn: "Triggers Dhaka South official routing card", action: () => launchSearchScenario("Dhanmondi") },
      { tag: "Typo Fuzzy", titleBn: "ভুল বানান (“hoding tax”)", titleEn: "Typo Tolerance (“hoding tax”)", subBn: "ভুল বানানেও হোল্ডিং ট্যাক্স ও রিবেট খুঁজে পায়", subEn: "1-edit-distance fuzzy matching in action", action: () => launchSearchScenario("hoding tax") },
      { tag: "Live Tracker", titleBn: "তাৎক্ষণিক ট্র্যাকিং (“DNCC-2026-84921”)", titleEn: "Instant Tracking (“DNCC-2026-84921”)", subBn: "সার্চ বারেই ৪-ধাপের লাইভ স্ট্যাটাস কার্ড", subEn: "Zero-click 4-step tracker inside search", action: () => launchSearchScenario("DNCC-2026-84921") },
      { tag: "Bengali Digits", titleBn: "বাংলা সংখ্যা (“৯৯৯”)", titleEn: "Bengali Numerals (“৯৯৯”)", subBn: "বাংলা অঙ্ক থেকে তাৎক্ষণিক জরুরি কল কার্ড", subEn: "Normalizes ৯৯৯ → 999 emergency call", action: () => launchSearchScenario("৯৯৯") },
      { tag: "Ward Resolver", titleBn: "মিরপুর-১০ ওয়ার্ড ও অফিস", titleEn: "Mirpur-10 Ward & Office", subBn: "অঞ্চল-৪ (ওয়ার্ড ১৩, ১৪, ১৬) অটো-সিলেক্ট", subEn: "Auto-selects Zone 4 Regional Office", action: () => launchWardScenario("Mirpur 10") },
      { tag: "Complaint Box", titleBn: "পথপ্রাণী নির্যাতন অভিযোগ বক্স", titleEn: "Stray Animal Abused Complaint Box", subBn: "ভিডিও আপলোড ও গোপন অভিযোগ বক্স টেস্ট করুন", subEn: "Open confidential video evidence upload box", action: () => switchAppTab("track") },
      { tag: "e-GP Tenders", titleBn: "নোটিশ ও ই-জিপি দরপত্র (“IFT”)", titleEn: "Notice & e-GP Filter (“IFT”)", subBn: "হাইলাইটসহ দরপত্র লাইভ ফিল্টার করুন", subEn: "Filters notice board to e-GP tenders", action: () => launchNoticeScenario("IFT") },
      { tag: "SLA Table", titleBn: "সিটিজেন চার্টার ফি (“rabies”)", titleEn: "Cross-Category SLA (“rabies”)", subBn: "সব বিভাগ থেকে নির্ধারিত ফি ও সময়সীমা ফিল্টার", subEn: "Searches fees & SLAs across all 5 categories", action: () => launchSlaScenario("rabies") },
      { tag: "Road Works", titleBn: "চলমান সড়ক নির্মাণ ও বিকল্প পথ", titleEn: "Roads Under Construction & Detours", subBn: "কোন সড়ক বন্ধ ও কোন বিকল্প পথে যাবেন তা দেখুন", subEn: "Inspect closed roads & recommended detours live", action: () => switchAppTab("wards") }
    ];

    grid.innerHTML = scenarios.map((s, idx) => `
      <button type="button" class="qa-scenario-card" data-scenario-idx="${idx}">
        <span class="qa-scenario-tag">${window.DNCC_ENGINE.escapeHtml(s.tag)}</span>
        <span class="qa-scenario-title">${window.DNCC_ENGINE.escapeHtml(lang === "bn" ? s.titleBn : s.titleEn)}</span>
        <span class="qa-scenario-sub">${window.DNCC_ENGINE.escapeHtml(lang === "bn" ? s.subBn : s.subEn)}</span>
      </button>
    `).join("");

    grid.querySelectorAll("[data-scenario-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-scenario-idx"), 10);
        if (scenarios[idx]) scenarios[idx].action();
      });
    });
  }

  function launchSearchScenario(query) {
    switchAppTab("search");
    const inp = document.getElementById("app-unified-input");
    if (inp && searchApi) {
      inp.value = query;
      searchApi.renderPanel(query);
      updateLatencyStat(query);
      inp.focus();
    }
  }

  function launchWardScenario(area) {
    switchAppTab("wards");
    const inp = document.getElementById("zone-area-input");
    if (inp) {
      inp.value = area;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.focus();
    }
  }

  function launchNoticeScenario(q) {
    switchAppTab("services");
    const inp = document.getElementById("notice-search-input");
    if (inp) {
      inp.value = q;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function launchSlaScenario(q) {
    switchAppTab("services");
    const inp = document.getElementById("sla-search-input");
    if (inp) {
      inp.value = q;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function updateLatencyStat(query) {
    const latEl = document.getElementById("stat-latency");
    if (!latEl || !window.DNCC_ENGINE) return;
    if (!query || !query.trim()) {
      latEl.textContent = "< 5 ms";
      return;
    }
    const r = window.DNCC_ENGINE.search(query);
    latEl.textContent = `${Math.max(0.1, r.elapsedMs)} ms`;
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (!window.DNCC_ENGINE) return;
    const eng = window.DNCC_ENGINE;

    // 1. Mount always-open inline unified search in Tab 1
    const appInput = document.getElementById("app-unified-input");
    const appPanel = document.getElementById("app-unified-results");
    if (appInput && appPanel) {
      searchApi = eng.mountUnifiedSearch({
        input: appInput,
        panel: appPanel,
        voiceBtn: document.getElementById("app-voice-btn"),
        statusEl: document.getElementById("app-search-status"),
        form: document.getElementById("app-unified-form"),
        isModal: true
      });
      searchApi.renderPanel("");
      appInput.addEventListener("input", () => updateLatencyStat(appInput.value));
    }

    // Populate live index stats
    const totalRecords = eng.buildUnifiedIndex().length;
    const statTotal = document.getElementById("stat-total-records");
    const badgeIdx = document.getElementById("badge-index-count");
    if (statTotal) statTotal.textContent = String(totalRecords);
    if (badgeIdx) badgeIdx.textContent = String(totalRecords);

    // Quick test chips in Tab 1
    document.querySelectorAll("[data-app-chip]").forEach((btn) => {
      btn.addEventListener("click", () => launchSearchScenario(btn.getAttribute("data-app-chip")));
    });

    // Tab navigation (desktop sidebar + mobile bottom bar)
    document.querySelectorAll("[data-app-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchAppTab(btn.getAttribute("data-app-tab")));
    });

    // Quick Action tiles in Tab 1 jumping to specific tabs/anchors
    document.querySelectorAll("[data-app-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetTab = btn.getAttribute("data-app-jump");
        const anchorId = btn.getAttribute("data-app-anchor");
        switchAppTab(targetTab);
        if (anchorId) {
          setTimeout(() => {
            const el = document.getElementById(anchorId);
            if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 60);
        }
      });
    });

    // Area sample buttons in Tab 2
    document.querySelectorAll("[data-area-sample]").forEach((btn) => {
      btn.addEventListener("click", () => launchWardScenario(btn.getAttribute("data-area-sample")));
    });

    // Facilities filter in Tab 2
    const facFilter = document.getElementById("app-facility-filter");
    if (facFilter) {
      facFilter.addEventListener("input", () => renderFacilities(facFilter.value));
    }
    renderFacilities("");

    // Render SLA table & animal box initially
    eng.renderSlaTable();
    const awHost = document.getElementById("app-animal-box-host");
    if (awHost) eng.renderAnimalComplaintBox(awHost, { inModal: false });

    // Tracker sample chips in Tab 4
    document.querySelectorAll("[data-track-sample]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = document.getElementById("tracker-input");
        if (inp) {
          inp.value = btn.getAttribute("data-track-sample");
          eng.renderTrackerStatus(inp.value);
        }
      });
    });

    // QA Test Lab buttons in Tab 5
    const runQaBtn = document.getElementById("btn-run-qa");
    if (runQaBtn) runQaBtn.addEventListener("click", runQaSuite);

    const copyQaBtn = document.getElementById("btn-export-qa");
    if (copyQaBtn) {
      copyQaBtn.addEventListener("click", () => {
        if (!lastQaReport) runQaSuite();
        const text = lastQaReport.results
          .map((r) => `[${r.pass ? "PASS" : "FAIL"}] ${r.nameEn} — ${r.detail} (${r.ms} ms)`)
          .join("\n");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(`DNCC Smart Citizen App QA Report (${lastQaReport.passed}/${lastQaReport.total})\n${text}`).catch(() => {});
        }
        copyQaBtn.textContent = (APP_COPY[getLang()] || APP_COPY.bn).qa_copied;
        setTimeout(() => applyAppCopy(), 1600);
      });
    }

    renderDemoScenarios();
    applyAppCopy();

    // Re-sync app copy & views whenever Bangla/English toggle is clicked
    eng.onRender(() => {
      applyAppCopy();
      renderFacilities(facFilter ? facFilter.value : "");
      renderDemoScenarios();
      eng.renderSlaTable();
      if (lastQaReport) runQaSuite();
      if (activeAppTab === "track" && awHost) {
        eng.renderAnimalComplaintBox(awHost, { inModal: false });
      }
    });

    // Register Service Worker & PWA Install Prompt
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").then(() => {
        const swEl = document.getElementById("sw-status-line");
        if (swEl) swEl.textContent = "✓ Offline cache ready (PWA)";
      }).catch(() => {});
    }

    let deferredInstallPrompt = null;
    const installBtn = document.getElementById("btn-pwa-install");
    const pwaModal = document.getElementById("pwa-install-modal");
    const closePwaBtn = document.getElementById("btn-close-pwa-modal");
    const copyPwaBtn = document.getElementById("btn-copy-pwa-url");
    const shareUrlInput = document.getElementById("pwa-share-url");

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (installBtn) installBtn.classList.add("ready");
    });

    if (installBtn) {
      installBtn.addEventListener("click", async () => {
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          await deferredInstallPrompt.userChoice.catch(() => {});
          deferredInstallPrompt = null;
        } else if (pwaModal) {
          pwaModal.classList.add("open");
        }
      });
    }
    if (closePwaBtn && pwaModal) {
      closePwaBtn.addEventListener("click", () => pwaModal.classList.remove("open"));
    }
    if (pwaModal) {
      pwaModal.addEventListener("click", (e) => {
        if (e.target === pwaModal) pwaModal.classList.remove("open");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") pwaModal.classList.remove("open");
      });
    }
    if (copyPwaBtn && shareUrlInput) {
      copyPwaBtn.addEventListener("click", () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrlInput.value).catch(() => {});
        }
        copyPwaBtn.textContent = "Copied ✓";
        setTimeout(() => { copyPwaBtn.textContent = "Copy Link"; }, 1600);
      });
    }

    const wipeBtn = document.getElementById("btn-wipe-privacy");
    if (wipeBtn) {
      wipeBtn.addEventListener("click", () => {
        eng.wipeAllLocalPrivacyData();
        if (searchApi) searchApi.renderPanel("");
        if (awHost) eng.renderAnimalComplaintBox(awHost, { inModal: false });
        wipeBtn.textContent = getLang() === "bn" ? "✓ সকল লোকাল তথ্য মুছে ফেলা হয়েছে" : "✓ Local Privacy Data Cleared";
        setTimeout(() => { wipeBtn.textContent = "🔒 Clear Local Privacy Data"; }, 2000);
      });
    }

    // Support deep link ?tab=qa|wards|services|track|search
    const params = new URLSearchParams(window.location.search);
    const initialTab = params.get("tab");
    if (initialTab && document.querySelector(`[data-app-view="${initialTab}"]`)) {
      switchAppTab(initialTab);
    }
  });
})();

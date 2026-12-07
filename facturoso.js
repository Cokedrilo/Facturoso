/* Facturoso web pages: fills in what is configured in window.FACTUROSO (config.js: the download, links, donations,
   suggestions) and runs the small interactive pieces. One script for the four pages: each block looks for its own
   elements and does nothing when the page does not have them. Without this script the pages still read from top to
   bottom; only the demo, the question before the download and the suggestions form need it. */
(function () {
  "use strict";
  var root = document.querySelector(".fct");
  if (!root) return;
  root.classList.add("fct-js");
  // Two languages: the Spanish pages and the English ones (en/), told apart by <html lang>. t(es, en) gives the text
  // of this page's language. In config.js, a key ending in "En" (softwareUrlEn, downloadNoteEn…) replaces its
  // Spanish twin on the English pages, and so does "noteEn" in a donation way.
  var EN = /^en\b/i.test(document.documentElement.lang || "");
  function t(es, en) { return EN ? en : es; }
  var conf = window.FACTUROSO || {}, cfg = {};
  Object.keys(conf).forEach(function (k) { cfg[k] = conf[k]; });
  if (EN) Object.keys(conf).forEach(function (k) {
    var m = /^(.+)En$/.exec(k);
    if (m && conf[k] !== undefined) cfg[m[1]] = conf[k];
  });

  function one(sel, el) { return (el || root).querySelector(sel); }
  function all(sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); }

  function follow(href, download) {                         // a link, followed as if it had been clicked
    var a = document.createElement("a");
    a.href = href;
    if (download) a.setAttribute("download", "");
    a.hidden = true;
    root.appendChild(a);
    a.click();
    root.removeChild(a);
  }

  function embed(way) {                                      // the platform's own donation panel, inside the page
    var box = document.createElement("div"), frame = document.createElement("iframe");
    var p = document.createElement("p"), a = document.createElement("a");
    box.className = "fct-embed";
    frame.src = way.embedUrl;
    frame.height = String(way.embedHeight || 712);
    frame.title = t("Donar con ", "Donate with ") + (way.name || t("la plataforma de donaciones", "the donation platform"));
    box.appendChild(frame);
    p.className = "fct-note";
    p.appendChild(document.createTextNode(t("¿No se ve el panel? ", "Can't see the panel? ")));
    a.href = way.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = t("Dona en la página de " + (way.name || "donaciones"),
                      "Open " + (way.name || "the donation page") + " in a new tab");
    p.appendChild(a);
    p.appendChild(document.createTextNode("."));
    box.appendChild(p);
    return box;
  }

  // ---------------------------------------------------------------- links
  function show(sel, on) { var el = one(sel); if (el && on) el.hidden = false; }

  all("[data-fct-link]").forEach(function (a) {
    var key = a.getAttribute("data-fct-link");
    if (cfg[key]) a.setAttribute("href", cfg[key]);
    else if (key in cfg && a.classList.contains("fct-back")) {                    // "" = no Software section to go to
      a.hidden = true;
      root.classList.add("fct-no-back");
    }
  });
  // shown inside another site's page (an iframe): the links that leave Facturoso open in that whole page, not here
  var framed = true;
  try { framed = window.top !== window.self; } catch (e) { /* a page of another site: framed */ }
  if (framed) {
    root.classList.add("fct-framed");
    all("[data-fct-link]").forEach(function (a) { a.target = "_top"; });
    // The frame does not scroll: the page around it does. The code that holds the frame (see "Dentro de otra web" in
    // the README) listens for these two messages: how tall Facturoso is now, and where to take the visitor.
    var tell = function (msg) { msg.facturoso = 1; window.parent.postMessage(msg, "*"); };
    var tall = 0, measure = function () {
      var h = Math.ceil(document.documentElement.getBoundingClientRect().height);
      if (h !== tall) { tall = h; tell({ height: h }); }
    };
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(document.body);
    window.addEventListener("load", measure);
    measure();
    var goTo = function (el) { tell({ scroll: el ? Math.round(el.getBoundingClientRect().top) : 0 }); };
    document.addEventListener("click", function (ev) {    // a link to a part of this same page
      var a = ev.target.closest("a[href^='#']"), el = a && a.getAttribute("href").length > 1 &&
                                                       document.getElementById(a.getAttribute("href").slice(1));
      if (el) { ev.preventDefault(); goTo(el); }
    });
    window.addEventListener("load", function () {          // another Facturoso page: from its top, or its part
      var el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (el) goTo(el);
      else if (document.referrer.indexOf(location.origin) === 0) goTo(null);
    });
  }
  show("#fct-contact", cfg.contactUrl);
  show("#fct-manual", cfg.manualUrl);
  all("[data-fct-soon]").forEach(function (el) {                                    // "not published yet" lines
    el.hidden = !!(cfg.downloadUrl || cfg.downloadUrlMac);
  });

  // ---------------------------------------------------------------- Windows or Mac
  // One file per system (config.js). The visitor's own system is chosen first; the buttons switch it, and every
  // element marked data-fct-os="win" or "mac" (the first steps, the warning on opening) follows the choice.
  var files = { win: cfg.downloadUrl || "", mac: cfg.downloadUrlMac || "" };
  var osNames = { win: "Windows", mac: "Mac" };
  var osAvailable = ["win", "mac"].filter(function (k) { return files[k]; });
  var osMine = /Mac/i.test(navigator.platform || navigator.userAgent) && !/iPhone|iPad/i.test(navigator.userAgent)
    ? "mac" : "win";
  var os = !osAvailable.length || osAvailable.indexOf(osMine) >= 0 ? osMine : osAvailable[0];
  var osWatchers = [];
  var setOs = function (k) {
    os = k;
    all("[data-fct-os]").forEach(function (el) { el.hidden = el.getAttribute("data-fct-os") !== k; });
    all("[data-fct-os-pick]").forEach(function (b) {
      var on = b.getAttribute("data-fct-os-pick") === k;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    osWatchers.forEach(function (fn) { fn(k); });
  };
  all("[data-fct-os-pick]").forEach(function (b) {
    b.addEventListener("click", function () { setOs(b.getAttribute("data-fct-os-pick")); });
  });
  all(".fct-os-steps").forEach(function (el) { el.hidden = false; });

  // ---------------------------------------------------------------- donations: one button per configured way
  var donate = one("#fct-donate");
  var ways = (cfg.donate || []).filter(function (d) { return d && d.url; });
  if (donate && ways.length) {
    donate.textContent = "";
    ways.forEach(function (d, i) {
      var box = document.createElement("div"), a = document.createElement("a");
      box.className = "fct-donate-way";
      a.className = "fct-btn fct-btn-big" + (i ? " fct-btn-ghost" : "");
      a.href = d.url;
      a.rel = "noopener";
      a.textContent = d.name ? t("Donar con ", "Donate with ") + d.name : t("Hacer una donación", "Make a donation");
      if (d.embedUrl) {                                    // the panel opens here, in place of the buttons
        a.addEventListener("click", function (ev) {
          ev.preventDefault();
          all(".fct-donate-way", donate).forEach(function (w) { w.hidden = true; });
          var panel = embed(d);
          donate.appendChild(panel);
          one("iframe", panel).focus();
        });
      }
      box.appendChild(a);
      var dNote = (EN && d.noteEn) || d.note;
      if (dNote) {
        var small = document.createElement("small");
        small.textContent = dNote;
        box.appendChild(small);
      }
      donate.appendChild(box);
    });
    one("#fct-donate-note").hidden = true;
  }

  // ---------------------------------------------------------------- download: free, after asking about a donation
  // The visitor answers with an amount. With 0 the button is the download itself; with more, the button is the link
  // to the donation page (in another tab) and the download starts at the same time. Either way the question then
  // gives way to the thanks. Nothing is checked: the donation is voluntary and the file is the same for everybody.
  var get = one("#fct-get");
  if (get) {
    var file = files[os], cur = cfg.currency || "€";
    var ask = one("#fct-get-ask"), amountsEl = one("#fct-amounts"), other = one("#fct-amount-other");
    var waysEl = one("#fct-get-ways"), go = one("#fct-get-go"), getNote = one("#fct-get-note");
    var amount = null, way = ways[0] || null;               // no amount until the visitor chooses one

    var price = function (n) {                              // 5 -> "5 €", 2.5 -> "2,50 €"; in English "€5", "€2.50"
      return EN ? cur + (n % 1 ? n.toFixed(2) : String(n))
                : (n % 1 ? n.toFixed(2).replace(".", ",") : String(n)) + " " + cur;
    };
    var payUrl = function () {                              // the donation page, with the amount if the link takes it
      return (way.amountUrl || way.url).replace(/\{amount\}/g, encodeURIComponent(String(amount)));
    };

    var refresh = function () {
      all("button", amountsEl).forEach(function (b) {
        var on = other.value === "" && amount !== null && Number(b.getAttribute("data-amount")) === amount;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      var paying = amount > 0;
      waysEl.hidden = !(paying && ways.length > 1);
      go.classList.toggle("is-off", amount === null);
      if (amount === null) {
        ["href", "target", "rel", "download"].forEach(function (name) { go.removeAttribute(name); });
        go.setAttribute("aria-disabled", "true");
        go.textContent = t("Elige una cantidad", "Choose an amount");
        getNote.textContent = t("Elige una cantidad para seguir. Con 0 lo descargas gratis.",
                                "Choose an amount to continue. With 0 you download it for free.");
        return;
      }
      go.removeAttribute("aria-disabled");
      if (paying && way.embedUrl) {                         // the donation happens here, in the platform's panel
        go.href = file;
        go.removeAttribute("target");
        go.removeAttribute("rel");
        go.setAttribute("download", "");
        go.textContent = t("Donar " + price(amount) + " y descargar", "Donate " + price(amount) + " and download");
        getNote.textContent = t("La donación se hace aquí mismo, con " + (way.name || "la plataforma de donaciones") +
                                ". La descarga empieza a la vez.",
                                "You donate right here, with " + (way.name || "the donation platform") +
                                ". The download starts at the same time.");
      } else if (paying) {
        go.href = payUrl();
        go.target = "_blank";
        go.rel = "noopener";
        go.removeAttribute("download");
        go.textContent = t("Donar " + price(amount) + " y descargar", "Donate " + price(amount) + " and download");
        getNote.textContent = t("La donación se completa en " + (way.name || "otra página") +
                                ", que se abre en otra pestaña. La descarga empieza a la vez.",
                                "You complete the donation on " + (way.name || "another page") +
                                ", which opens in another tab. The download starts at the same time.");
      } else {
        go.href = file;
        go.removeAttribute("target");
        go.removeAttribute("rel");
        go.setAttribute("download", "");
        go.textContent = t("Descargar gratis", "Download for free");
        getNote.textContent = t("Sin registro y sin correo: la descarga empieza al momento.",
                                "No sign-up and no email: the download starts right away.");
      }
    };

    var thanks = function () {
      var paid = amount > 0, title = one("#fct-thanks-title");
      one("#fct-get-view").hidden = true;
      one("#fct-thanks").hidden = false;
      one("#fct-thanks-link").href = file;
      one("#fct-thanks-retry").hidden = false;
      if (paid && way.embedUrl) {
        var slot = one("#fct-thanks-embed");
        title.textContent = t("¡Gracias por apoyar Facturoso!", "Thank you for supporting Facturoso!");
        one("#fct-thanks-text").textContent = t("La descarga ya debería estar en marcha. Completa aquí tu donación de " +
                                                price(amount) + ": escribe la cantidad en el panel y confírmala.",
                                                "Your download should be under way. Complete your donation of " +
                                                price(amount) + " here: type the amount in the panel and confirm it.");
        slot.textContent = "";
        slot.appendChild(embed(way));
        slot.hidden = false;
        one("#fct-thanks-later").hidden = true;
      } else if (paid) {
        title.textContent = t("¡Gracias por apoyar Facturoso!", "Thank you for supporting Facturoso!");
        one("#fct-thanks-text").textContent = t("La descarga ya debería estar en marcha.",
                                                "Your download should be under way.");
        one("#fct-thanks-way").textContent = way.name || t("la página de donaciones", "the donation page");
        one("#fct-thanks-amount").textContent = price(amount);
        one("#fct-thanks-pay-link").href = payUrl();
        one("#fct-thanks-pay").hidden = false;
        one("#fct-thanks-later").hidden = true;
      }
      one("#descarga").scrollIntoView();
      title.focus({ preventScroll: true });                 // so that a screen reader says it
    };

    var offered = (cfg.amounts || [3, 5, 10]).map(Number).filter(function (n) { return n > 0; });
    [0].concat(offered).forEach(function (n) {              // 0 is always there, and first
      var b = document.createElement("button"), big = document.createElement("b");
      b.type = "button";
      b.className = "fct-amount";
      b.setAttribute("data-amount", n);
      big.textContent = price(n);
      b.appendChild(big);
      if (!n) {
        var free = document.createElement("small");
        free.textContent = t("Gratis", "Free");
        b.appendChild(free);
      }
      amountsEl.appendChild(b);
    });
    one("#fct-amount-cur").textContent = cur;
    if (ways.length > 1) {                                  // several ways of donating: the visitor picks one
      var withLabel = document.createElement("span");
      withLabel.textContent = t("Donar con", "Donate with");
      waysEl.appendChild(withLabel);
      ways.forEach(function (d, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "fct-pill" + (i ? "" : " is-on");
        b.setAttribute("aria-pressed", i ? "false" : "true");
        b.textContent = d.name || t("Opción ", "Option ") + (i + 1);
        b.addEventListener("click", function () {
          way = d;
          all("button", waysEl).forEach(function (x) {
            x.classList.toggle("is-on", x === b);
            x.setAttribute("aria-pressed", x === b ? "true" : "false");
          });
          refresh();
        });
        waysEl.appendChild(b);
      });
    }

    amountsEl.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-amount]");
      if (!b) return;
      other.value = "";
      amount = Number(b.getAttribute("data-amount"));
      refresh();
    });
    other.addEventListener("input", function () {
      var n = parseFloat(other.value);
      amount = other.value === "" || !(n >= 0) ? null : Math.min(9999, Math.round(n * 100) / 100);
      refresh();
    });
    other.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") { ev.preventDefault(); go.click(); }
    });
    go.addEventListener("click", function (ev) {
      if (amount === null || !file) { ev.preventDefault(); return; }
      if (amount > 0 && !way.embedUrl) follow(file, true);  // the button itself is the link to the donation page
      thanks();
    });

    if (file && ways.length) {                              // the question, switched on
      ask.disabled = false;
      refresh();
    } else if (file) {                                      // nowhere to donate yet: there is nothing to ask
      ask.hidden = true;
      one("#fct-get-sub").textContent = t("La descarga es gratuita y completa.", "The download is free and complete.");
      amount = 0;
      refresh();
    }                                                       // no file yet: it stays as written, "coming soon"

    // the file follows the system chosen; a system without a file is not offered here
    var notes = { win: cfg.downloadNote || "", mac: cfg.downloadNoteMac || "" };
    var needs = { win: t("Para Windows 10 y 11.", "For Windows 10 and 11."),
                  mac: t("Para Mac con chip de Apple (M1 o posterior) y macOS 12 o más reciente.",
                         "For Macs with Apple silicon (M1 or later) and macOS 12 or newer.") };
    var osPick = one("#fct-get-os"), fileNote = one("#fct-get-file");
    all("[data-fct-os-pick]", osPick).forEach(function (b) {
      b.hidden = !files[b.getAttribute("data-fct-os-pick")];
    });
    osPick.hidden = osAvailable.length < 2;
    osWatchers.push(function (k) {
      if (!files[k]) return;
      file = files[k];
      if (!ways.length) one("#fct-get-title").textContent = t("Facturoso para ", "Facturoso for ") + osNames[k];
      fileNote.textContent = needs[k] + (notes[k] ? " " + notes[k] : "");
      fileNote.hidden = false;
      if (amount !== null) refresh();
    });
  }
  setOs(os);

  // ---------------------------------------------------------------- suggestions: by e-mail or to a form service
  var form = one("#fct-suggest");
  if (form) {
    var note = one("#fct-suggest-note"), text = one("textarea", form), send = one("button[type=submit]", form);
    var mail = one("input[type=email]", form);
    var mode = cfg.suggestionsUrl ? "post" : cfg.suggestionsEmail ? "mail" : "";
    if (mode) {
      one("fieldset", form).disabled = false;
      note.textContent = mode === "mail"
        ? t("Al enviar se abre tu programa de correo, con el mensaje ya escrito.",
            "Sending opens your email app with the message already written.")
        : t("Solo se envía lo que escribas aquí.", "Only what you write here is sent.");
    }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!mode) return;
      var msg = text.value.trim();
      if (!msg) { note.textContent = t("Escribe primero tu mensaje.", "Write your message first."); text.focus(); return; }
      var from = mail.value.trim();                         // required: there is no answering without it
      if (!from || !mail.checkValidity()) {
        note.textContent = from ? t("Revisa tu correo: no parece una dirección válida.",
                                    "Check your email: it doesn't look like a valid address.")
                                : t("Escribe tu correo para poder responderte.", "Enter your email so I can reply.");
        mail.focus();
        return;
      }
      var kind = (one("input[name=tipo]:checked", form) || {}).value || t("Sugerencia", "Suggestion");
      var subject = t("Facturoso · ", "Facturoso (EN) · ") + kind;   // (EN): the answer goes in English
      if (mode === "mail") {
        follow("mailto:" + cfg.suggestionsEmail + "?subject=" + encodeURIComponent(subject) +
               "&body=" + encodeURIComponent(msg + "\n\n" + t("Correo de contacto: ", "Contact email: ") + from));
        note.textContent = t("Se ha abierto tu programa de correo. Si no ha pasado nada, escribe a ",
                             "Your email app should have opened. If nothing happened, write to ") + cfg.suggestionsEmail + ".";
        return;
      }
      send.disabled = true;
      note.textContent = t("Enviando…", "Sending…");
      var data = new FormData(form);
      data.append("_subject", subject);                       // the subject of the mail (Formspree and the like)
      fetch(cfg.suggestionsUrl, { method: "POST", headers: { Accept: "application/json" }, body: data })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.reset();
          note.textContent = t("¡Gracias! Tu mensaje ha llegado.", "Thank you! Your message has arrived.");
        })
        .catch(function () {
          note.textContent = t("No se ha podido enviar. Inténtalo de nuevo dentro de un rato.",
                               "It couldn't be sent. Please try again in a while.");
        })
        .then(function () { send.disabled = false; });
    });
  }

  // ---------------------------------------------------------------- top bar: a line once the page has moved
  var top = one(".fct-top");
  if (top) {
    var stuck = function () { top.classList.toggle("is-stuck", window.scrollY > 8); };
    window.addEventListener("scroll", stuck, { passive: true });
    stuck();
  }

  // ---------------------------------------------------------------- appear on scroll
  var hidden = all(".fct-reveal");
  if ("IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); seen.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
    hidden.forEach(function (el) { seen.observe(el); });
  } else {
    hidden.forEach(function (el) { el.classList.add("is-in"); });
  }

  // ---------------------------------------------------------------- templates: a thumbnail shows its design in large
  var thumbs = one("#fct-thumbs");
  if (thumbs) {
    thumbs.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-tpl]");
      if (!b) return;
      all("button", thumbs).forEach(function (x) {
        x.classList.toggle("is-on", x === b);
        x.setAttribute("aria-pressed", x === b ? "true" : "false");
      });
      var name = one("span", b).textContent, big = one("#fct-tpl-big");
      big.src = one("img", b).src;
      big.alt = t("Plantilla " + name, name + " template");
      one("#fct-tpl-name").textContent = name;
      one("#fct-tpl-desc").textContent = b.getAttribute("data-desc");
    });
  }

  // ---------------------------------------------------------------- editor options: one picture per choice
  all("[data-fct-option]").forEach(function (box) {
    var img = one("img", box), option = box.getAttribute("data-fct-option");
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-val]");
      if (!b) return;
      all("button[data-val]", box).forEach(function (x) { x.classList.toggle("is-on", x === b); });
      img.src = img.src.replace(/op-[a-z]+-[a-z]+\.png$/, "op-" + option + "-" + b.getAttribute("data-val") + ".png");
    });
  });

  // ---------------------------------------------------------------- live demo
  // A month, two clients and the invoice of the chosen one, with the application's own rules: the days are grouped
  // by week (Monday to Sunday), each line is quantity x rate, and VAT / withholding are added to the base.
  var cal = one("#fct-cal");
  if (!cal) return;
  var YEAR = 2026, MONTH = 10;                              // November 2026, the month of the screenshots
  var MONTH_NAME = t("noviembre", "November");
  var CLIENTS = {                                           // each one with its own rate and taxes, as in the application
    a: { name: t("Empresa A", "Company A"), subject: t("Servicio A", "Service A"), number: "2026001", rate: 250,
         iva: true, irpf: true },
    b: { name: t("Empresa B", "Company B"), subject: t("Servicio B", "Service B"), number: "2026002", rate: 300,
         iva: true, irpf: true }
  };
  var current = "a";                                        // the client being marked and invoiced
  var days = {};                                            // day of the month -> { c: client, q: 1 (full day) or 0.5 }
  [2, 3, 4, 5, 9, 10, 11, 12, 13].forEach(function (d) { days[d] = { c: "a", q: 1 }; });
  days[6] = { c: "a", q: 0.5 };
  [16, 17, 18].forEach(function (d) { days[d] = { c: "b", q: 1 }; });
  days[20] = { c: "b", q: 0.5 };
  var HINT_DAY = 23;                                        // carries the "click here" pointer until the first click
  var rate = one("#fct-rate"), iva = one("#fct-iva"), irpf = one("#fct-irpf"), who = one("#fct-rate-who");
  var rowsEl = one("#fct-rows"), totalsEl = one("#fct-totals"), sumEl = one("#fct-cal-sum"), sheet = one("#fct-sheet");
  var invClient = one("#fct-inv-client"), invNumber = one("#fct-inv-number"), invSubject = one("#fct-inv-subject");
  var count = new Date(YEAR, MONTH + 1, 0).getDate();
  var lead = (new Date(YEAR, MONTH, 1).getDay() + 6) % 7;   // empty cells before the 1st; weeks start on Monday

  function round2(x) { return Math.round(x * 100) / 100; }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function money(x) {                                       // 1234.5 -> "1.234,50 €"; in English "€1,234.50"
    var s = Math.abs(x).toFixed(2).split(".");
    return (x < 0 ? "−" : "") + (EN ? "€" + s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + s[1]
                                    : s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + s[1] + " €");
  }
  function qty(q) {                                         // 1 -> "1 día", 4.5 -> "4,5 días"; "1 day", "4.5 days"
    var single = Math.abs(q - 1) < 1e-9;
    return EN ? String(round2(q)) + (single ? " day" : " days")
              : String(round2(q)).replace(".", ",") + (single ? " día" : " días");
  }

  function build() {
    var html = t("LMXJVSD", "MTWTFSS").split("").map(function (c) { return '<span class="fct-cal-dow">' + c + "</span>"; }).join("");
    for (var i = 0; i < lead; i++) html += "<span></span>";
    for (var d = 1; d <= count; d++) {
      html += '<button type="button" class="fct-day' + ((lead + d - 1) % 7 > 4 ? " is-weekend" : "") +
              (d === HINT_DAY ? " is-hint" : "") + '" data-day="' + d + '"><span>' + d + "</span><small></small></button>";
    }
    cal.innerHTML = html;
  }

  function unhint() {                                       // the visitor has got it: no more pointer
    var h = one(".fct-day.is-hint", cal);
    if (h) h.classList.remove("is-hint");
  }

  function invoice(id) {                                    // a client's lines, one per week, and what they add up to
    var weeks = {}, order = [], worked = 0, base = 0, r = CLIENTS[id].rate;
    Object.keys(days).map(Number).sort(function (a, b) { return a - b; }).forEach(function (d) {
      if (days[d].c !== id) return;
      var monday = new Date(YEAR, MONTH, d - (new Date(YEAR, MONTH, d).getDay() + 6) % 7).getTime();
      if (!(monday in weeks)) { weeks[monday] = 0; order.push(monday); }
      weeks[monday] += days[d].q;
      worked += days[d].q;
    });
    var lines = order.map(function (monday) {
      var amount = round2(weeks[monday] * r);
      base = round2(base + amount);
      return { monday: new Date(monday), qty: weeks[monday], amount: amount };
    });
    return { lines: lines, worked: worked, base: base };
  }

  function paint() {
    var c = CLIENTS[current];
    all(".fct-day", cal).forEach(function (b) {
      var d = b.getAttribute("data-day"), e = days[d];
      if (e) { b.setAttribute("data-q", e.q); b.setAttribute("data-c", e.c); }
      else { b.removeAttribute("data-q"); b.removeAttribute("data-c"); }
      b.classList.toggle("is-other", !!e && e.c !== current);          // another client's day: it stays in the background
      one("small", b).textContent = e && e.q === 0.5 ? "½" : "";
      b.setAttribute("aria-label", t(d + " de " + MONTH_NAME, MONTH_NAME + " " + d) + ": " +
                     (e ? (e.q === 1 ? t("jornada completa", "full day") : t("media jornada", "half day")) +
                          t(" para ", " for ") + CLIENTS[e.c].name : t("sin marcar", "unmarked")));
    });
    var inv = invoice(current), base = inv.base;
    rowsEl.innerHTML = inv.lines.map(function (l) {
      var m = l.monday;
      var dm = EN ? two(m.getMonth() + 1) + "/" + two(m.getDate()) : two(m.getDate()) + "/" + two(m.getMonth() + 1);
      return "<tr><td>" + t("Semana del ", "Week of ") + dm + "/" + m.getFullYear() +
             "</td><td>" + qty(l.qty) + "</td><td>" + money(c.rate) + "</td><td>" + money(l.amount) + "</td></tr>";
    }).join("") || '<tr class="fct-empty"><td colspan="4">' + t("Marca algún día para ", "Mark a day for ") + c.name +
                   ".</td></tr>";
    var vat = c.iva ? round2(base * 0.21) : 0, withheld = c.irpf ? round2(base * 0.15) : 0;
    var lines = [[t("Base imponible", "Subtotal"), money(base)]];
    if (c.iva) lines.push([t("IVA 21 %", "VAT 21%"), money(vat)]);
    if (c.irpf) lines.push([t("Retención IRPF 15 %", "Income tax withheld 15%"), money(-withheld)]);
    totalsEl.innerHTML = lines.map(function (l) { return "<dt>" + l[0] + "</dt><dd>" + l[1] + "</dd>"; }).join("") +
      '<dt class="fct-total">Total</dt><dd class="fct-total">' + money(round2(base + vat - withheld)) + "</dd>";
    totalsEl.classList.remove("is-bump");
    void totalsEl.offsetWidth;                              // restart the little bump of the total
    totalsEl.classList.add("is-bump");
    sumEl.innerHTML = Object.keys(CLIENTS).map(function (id) {          // what each client adds up to, as in the application
      var x = id === current ? inv : invoice(id);
      return x.worked ? '<span><i data-c="' + id + '"></i><b>' + CLIENTS[id].name + "</b> · " + qty(x.worked) + " · " +
                        money(x.base) + "</span>" : "";
    }).join("") || t("Nada marcado este mes", "Nothing marked this month");
  }

  function pick(id) {                                       // the client's own rate and taxes go to the controls
    current = id;
    var c = CLIENTS[id];
    all("[data-fct-client]").forEach(function (b) {
      var on = b.getAttribute("data-fct-client") === id;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    rate.value = c.rate;
    iva.checked = c.iva;
    irpf.checked = c.irpf;
    who.textContent = invClient.textContent = c.name;
    invNumber.textContent = c.number;
    invSubject.textContent = c.subject;
    paint();
  }

  cal.addEventListener("click", function (ev) {
    var b = ev.target.closest(".fct-day");
    if (!b) return;
    var d = b.getAttribute("data-day"), e = days[d];        // nothing (or another client's) -> full day -> half -> nothing
    if (!e || e.c !== current) days[d] = { c: current, q: 1 };
    else if (e.q === 1) e.q = 0.5;
    else delete days[d];
    unhint();
    paint();
  });
  rate.addEventListener("input", function () {
    CLIENTS[current].rate = Math.max(0, parseFloat(String(rate.value).replace(",", ".")) || 0);
    paint();
  });
  iva.addEventListener("change", function () { CLIENTS[current].iva = iva.checked; paint(); });
  irpf.addEventListener("change", function () { CLIENTS[current].irpf = irpf.checked; paint(); });
  root.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-fct-client], [data-fct-demo], [data-fct-look], [data-fct-color]");
    if (!b) return;
    if (b.hasAttribute("data-fct-client")) { pick(b.getAttribute("data-fct-client")); return; }
    if (b.hasAttribute("data-fct-demo")) {
      if (b.getAttribute("data-fct-demo") === "workdays") {             // the free working days, for the chosen client
        for (var d = 1; d <= count; d++) {
          if ((lead + d - 1) % 7 < 5 && (!days[d] || days[d].c === current)) days[d] = { c: current, q: 1 };
        }
      } else {
        days = {};
      }
      unhint();
      paint();
      return;
    }
    var attr = b.hasAttribute("data-fct-look") ? "data-fct-look" : "data-fct-color";
    all("[" + attr + "]").forEach(function (x) { x.classList.toggle("is-on", x === b); });
    if (attr === "data-fct-look") sheet.setAttribute("data-look", b.getAttribute(attr));
    else sheet.style.setProperty("--inv", b.getAttribute(attr));
  });

  build();
  pick(current);
})();

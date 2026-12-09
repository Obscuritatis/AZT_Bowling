/* Bowling AZT - app-code. Apart bestand zodat de Content Security Policy geen inline scripts hoeft toe te laten. */
(function () {
  "use strict";
  var AANTAL_BANEN = 12, SPELERS = 8, BEKER = 4, MAX_SCORE = 300;
  var START_JAAR = 2027, EDITIE_KEY = "azt-bowling-editie";
  var editie = (function () { try { var j = +localStorage.getItem(EDITIE_KEY); return j >= 2000 ? j : START_JAAR; } catch (e) { return START_JAAR; } })();
  var edities = [editie], bekeken = null, archief = {}, datums = {}, uren = {};
  var LS = "azt-bowling-" + editie;

  /* ---------- toestand ---------- */
  function legeBaan(nr) {
    var s = []; for (var i = 0; i < SPELERS; i++) s.push({ naam: "", mv: "", s1: null, s2: null, beker: false });
    return { nr: nr, afdeling: "", spelers: s };
  }
  var banen = {}; for (var n = 1; n <= AANTAL_BANEN; n++) banen[n] = legeBaan(n);
  function id(nr) { return "b" + String(nr).padStart(2, "0"); }
  function normaliseer(nr, d) {
    var b = legeBaan(nr);
    if (!d) return b;
    b.afdeling = typeof d.afdeling === "string" ? d.afdeling : "";
    var sp = Array.isArray(d.spelers) ? d.spelers : [];
    for (var i = 0; i < SPELERS; i++) {
      var x = sp[i] || {};
      b.spelers[i] = {
        naam: typeof x.naam === "string" ? x.naam : "",
        mv: x.mv === "M" || x.mv === "V" ? x.mv : "",
        s1: geldig(x.s1) ? x.s1 : null,
        s2: geldig(x.s2) ? x.s2 : null,
        beker: !!x.beker
      };
    }
    return b;
  }
  function geldig(v) { return typeof v === "number" && isFinite(v) && v >= 0 && v <= MAX_SCORE && Math.floor(v) === v; }

  /* ---------- opslag: gedeeld (db) of op dit toestel ---------- */
  var db = null, wachtrij = {}, bezig = {}, gewijzigd = {};
  function lokaalLaden() {
    try { var d = JSON.parse(localStorage.getItem(LS) || "null"); if (d) Object.keys(d).forEach(function (k) { banen[k] = normaliseer(+k, d[k]); }); } catch (e) {}
  }
  function lokaalBewaren() { try { localStorage.setItem(LS, JSON.stringify(banen)); } catch (e) {} }
  function zetOpslag(tekst, lokaal) { var o = document.getElementById("opslag"); o.textContent = tekst; o.classList.toggle("lokaal", !!lokaal); }

  function bewaar(nr) {
    lokaalBewaren();
    gewijzigd[nr] = true;
    if (!db) { if (!alleenLezen) zetOngepubliceerd(true); meldBewaard(nr, "Bewaard op dit toestel. Klik op Publiceer uitslag zodat iedereen het ziet."); return; }
    clearTimeout(wachtrij[nr]);
    meldBewaard(nr, "Bewaren…");
    wachtrij[nr] = setTimeout(function () { schrijf(nr); }, 500);
  }
  function schrijf(nr) {
    if (bezig[nr]) { wachtrij[nr] = setTimeout(function () { schrijf(nr); }, 300); return; }
    bezig[nr] = true;
    var b = banen[nr];
    db.doc("banen/" + id(nr)).set({ nr: nr, afdeling: b.afdeling, spelers: b.spelers, bijgewerkt: new Date().toISOString() })
      .then(function () { bezig[nr] = false; gewijzigd[nr] = false; meldBewaard(nr, "Bewaard en gedeeld"); })
      .catch(function (e) { bezig[nr] = false; meldBewaard(nr, "Niet bewaard in de gedeelde lijst (" + ((e && e.code) || "fout") + "). Wel bewaard op dit toestel."); });
  }
  function meldBewaard(nr, t) { var m = document.getElementById("bewaard"); if (m && open === nr) m.textContent = t; }

  lokaalLaden();
  zetOpslag("Bewaard op dit toestel", true);

  /* ---------- GitHub: iedereen leest scores.json, de beheerder publiceert ---------- */
  // Iedereen leest scores.json van deze site, zonder aanmelden.
  // De beheerder vult in op zijn eigen toestel en publiceert met een GitHub-sleutel
  // die enkel in zijn eigen browser bewaard wordt.
  // Eigenaar en repository volgen uit het adres (eigenaar.github.io/repository), zodat een verhuis van de repository vanzelf werkt.
  var GH = (function () {
    var host = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname), deel = location.pathname.split("/")[1];
    return { owner: host ? host[1] : "pz-wzc", repo: host && deel ? deel : "AZT_Bowling", tak: "main", lijst: "data/edities.json" };
  })();
  function padVan(jaar) { return "data/" + jaar + ".json"; }
  var SLEUTEL_KEY = "azt-bowling-sleutel", ONGEPUB_KEY = "azt-bowling-ongepubliceerd";
  var alleenLezen = false, geenToegang = false, ongepubliceerd = false, publiceertNu = false, laatstGepubliceerd = "";
  function sleutel() { try { return localStorage.getItem(SLEUTEL_KEY) || ""; } catch (e) { return ""; } }
  function zetSleutel(s) { try { if (s) localStorage.setItem(SLEUTEL_KEY, s); else localStorage.removeItem(SLEUTEL_KEY); } catch (e) {} }
  function uur(iso) { var d = new Date(iso); return isNaN(d) ? "" : String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }

  function zetAlleenLezen(aan) {
    alleenLezen = aan;
    document.body.classList.toggle("alleen-lezen", aan);
    if (aan) { if (open != null) sluitPaneel(); if (["#uitslag", "#spelregels", "#erelijst"].indexOf(location.hash) < 0) location.hash = "uitslag"; else route(); }
    else route();
    var k = document.getElementById("b-login");
    k.hidden = false; k.textContent = aan ? "Beheerder" : "Afmelden";
    tekenPublicatie();
  }
  function zetOngepubliceerd(aan) {
    ongepubliceerd = aan;
    try { if (aan) localStorage.setItem(ONGEPUB_KEY, "1"); else localStorage.removeItem(ONGEPUB_KEY); } catch (e) {}
    tekenPublicatie();
  }
  /* Vervaldatum van de GitHub-sleutel: alleen zichtbaar voor de beheerder, op dit toestel. */
  var VERVAL_KEY = "azt-bowling-sleutel-verval";
  function verval() { try { return localStorage.getItem(VERVAL_KEY) || ""; } catch (e) { return ""; } }
  function zetVerval(v) { try { if (v) localStorage.setItem(VERVAL_KEY, v); else localStorage.removeItem(VERVAL_KEY); } catch (e) {} }
  function sleutelWaarschuwing() {
    var v = verval(); if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return "";
    var d = new Date(v + "T00:00:00"), nu = new Date(); nu.setHours(0, 0, 0, 0); var n = Math.round((d - nu) / 864e5);
    var datum = d.toLocaleDateString("nl-BE", { day: "numeric", month: "long", year: "numeric" });
    if (n < 0) return "Je GitHub-sleutel is verlopen op " + datum + ". Maak een nieuwe sleutel (zie handleiding), meld je af en opnieuw aan.";
    if (n <= 30) return "Je GitHub-sleutel vervalt " + (n === 0 ? "vandaag" : n === 1 ? "morgen" : "over " + n + " dagen") + " (" + datum + "). Maak tijdig een nieuwe sleutel (zie handleiding).";
    return "";
  }
  (function () {
    var f = document.getElementById("f-verval"); if (!f) return;
    f.value = verval();
    f.addEventListener("change", function () { zetVerval(f.value); tekenPublicatie(); });
  })();
  function tekenPublicatie() {
    var doos = document.getElementById("balk-rechts"); doos.innerHTML = "";
    if (alleenLezen) { zetOpslag(laatstGepubliceerd ? "Bijgewerkt om " + uur(laatstGepubliceerd) : "Live", false); return; }
    zetOpslag(ongepubliceerd ? "Nog niet gepubliceerd" : "Alles gepubliceerd", ongepubliceerd);
    var w = sleutelWaarschuwing(); if (w) doos.appendChild(el("p", { class: "melding sleutel-waarschuwing", text: w }));
    doos.appendChild(el("button", { type: "button", class: "knop knop-rood", id: "b-publiceer", disabled: publiceertNu || !ongepubliceerd,
      text: publiceertNu ? "Publiceren…" : "Publiceer uitslag", onclick: publiceer }));
  }

  // Gepubliceerde scores ophalen (met ?t= zodat de browser geen oude versie toont).
  function haalJson(pad) {
    return fetch(pad + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function wisselEditie(jaar) {
    editie = jaar; LS = "azt-bowling-" + jaar;
    try { localStorage.setItem(EDITIE_KEY, String(jaar)); } catch (e) {}
    for (var nr = 1; nr <= AANTAL_BANEN; nr++) banen[nr] = legeBaan(nr);
    lokaalLaden(); bekeken = null; zetTitels();
  }
  function haalGepubliceerd(forceer) {
    return haalJson(GH.lijst).then(function (lijst) {
      if (lijst && Array.isArray(lijst.edities)) {
        edities = lijst.edities.map(Number).filter(function (j) { return j >= 2000; });
        datums = lijst.datums && typeof lijst.datums === "object" ? lijst.datums : {};
        uren = lijst.uren && typeof lijst.uren === "object" ? lijst.uren : {};
        var huidig = +lijst.huidig || Math.max.apply(null, edities);
        // Kijkers volgen altijd de huidige editie; de beheerder ook, tenzij hij zelf een nieuwere startte.
        if (huidig !== editie && (alleenLezen || (huidig > editie && !ongepubliceerd))) wisselEditie(huidig);
      }
      if (edities.indexOf(editie) < 0) edities.push(editie);
      zetTitels();
      return haalJson(padVan(editie));
    }).then(function (d) {
      if (!d || !d.banen) { tekenAlles(); tekenPublicatie(); return; }
      laatstGepubliceerd = d.bijgewerkt || "";
      if (!alleenLezen && ongepubliceerd && !forceer) { tekenPublicatie(); return; } // eigen wijzigingen niet overschrijven
      for (var nr = 1; nr <= AANTAL_BANEN; nr++) banen[nr] = normaliseer(nr, d.banen[nr]);
      lokaalBewaren();
      if (open && !document.getElementById("paneel").contains(document.activeElement)) tekenPaneel();
      tekenAlles(); tekenPublicatie();
    });
  }

  function api(pad, methode, body) {
    return fetch("https://api.github.com/repos/" + GH.owner + "/" + GH.repo + "/contents/" + pad + (methode === "GET" ? "?ref=" + GH.tak + "&t=" + Date.now() : ""), {
      method: methode, cache: "no-store",
      headers: { Authorization: "Bearer " + sleutel(), Accept: "application/vnd.github+json" },
      body: body ? JSON.stringify(body) : undefined
    });
  }
  function publiceer(poging) {
    if (publiceertNu) return;
    publiceertNu = true; tekenPublicatie();
    var nu = new Date().toISOString();
    var jaar = editie;
    function schrijfBestand(pad, data, bericht) {
      var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
      return api(pad, "GET").then(function (r) {
        if (r.status === 404) return null;
        if (!r.ok) throw r.status;
        return r.json();
      }).then(function (f) {
        return api(pad, "PUT", { message: bericht, content: b64, branch: GH.tak, sha: f ? f.sha : undefined });
      }).then(function (r) { if (!r.ok) throw r.status; return r; });
    }
    schrijfBestand(padVan(jaar), { jaar: jaar, bijgewerkt: nu, banen: banen }, "Scores " + jaar + " bijgewerkt " + uur(nu)).then(function () {
      // Lijst van edities bijwerken als dit jaar er nog niet in staat of nog niet de huidige is.
      return haalJson(GH.lijst).then(function (lijst) {
        var e = lijst && Array.isArray(lijst.edities) ? lijst.edities.map(Number) : [];
        var huidig = lijst ? +lijst.huidig : 0;
        var rest = lijst ? JSON.parse(JSON.stringify(lijst)) : {};
        if (e.indexOf(jaar) >= 0 && huidig >= jaar) return;
        if (e.indexOf(jaar) < 0) e.push(jaar);
        e.sort(function (a, b) { return a - b; });
        edities = e.slice();
        rest.huidig = Math.max(jaar, huidig || 0); rest.edities = e;
        return schrijfBestand(GH.lijst, rest, "Editie " + jaar + " toegevoegd");
      });
    }).then(function () {
      publiceertNu = false; laatstGepubliceerd = nu; zetOngepubliceerd(false);
      meldBewaard(open, "Gepubliceerd. Binnen ongeveer een minuut ziet iedereen de nieuwe stand.");
    }).catch(function (code) {
      publiceertNu = false;
      if (code === 409 && poging !== 2) { publiceer(2); return; }
      tekenPublicatie();
      var t = code === 401 || code === 403 ? "Publiceren lukt niet: je GitHub-sleutel is ongeldig of verlopen. Meld je af en opnieuw aan met een nieuwe sleutel."
        : "Publiceren lukt niet (" + (code || "geen verbinding") + "). Je scores staan veilig op dit toestel, probeer zo opnieuw.";
      toonFout(t);
    });
  }
  function toonFout(t) {
    var doos = document.getElementById("balk-rechts");
    doos.appendChild(el("p", { class: "fouttekst", style: "margin:6px 0 0;max-width:46ch", text: t }));
  }

  function startDb() {
    try { ongepubliceerd = localStorage.getItem(ONGEPUB_KEY) === "1"; } catch (e) {}
    zetAlleenLezen(!sleutel());
    haalGepubliceerd().then(herstelStand);
    // Kijkers krijgen nieuwe scores vanzelf, ook zonder te vernieuwen.
    setInterval(function () { if (!document.hidden) haalGepubliceerd(); }, 30000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) haalGepubliceerd(); });
  }

  /* ---------- beheerder aanmelden met GitHub-sleutel ---------- */
  var login = document.getElementById("login");
  document.getElementById("b-login").addEventListener("click", function () {
    if (!alleenLezen) {
      if (ongepubliceerd && !this.dataset.zeker) { this.dataset.zeker = "1"; this.textContent = "Niet gepubliceerd! Toch afmelden?"; return; }
      delete this.dataset.zeker; zetSleutel(""); zetOngepubliceerd(false); zetAlleenLezen(true); haalGepubliceerd(true); return;
    }
    login.hidden = false; document.getElementById("l-pw").focus();
  });
  document.getElementById("l-annuleer").addEventListener("click", function () { login.hidden = true; });
  document.getElementById("l-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var fout = document.getElementById("l-fout"); fout.textContent = "Controleren…";
    var s = document.getElementById("l-pw").value.trim();
    fetch("https://api.github.com/repos/" + GH.owner + "/" + GH.repo, { headers: { Authorization: "Bearer " + s, Accept: "application/vnd.github+json" }, cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (repo) {
        if (!repo || !repo.permissions || !repo.permissions.push) { fout.textContent = "Deze sleutel werkt niet of mag niet schrijven in AZT_Bowling. Kijk de stappen in de handleiding na."; return; }
        var lv = document.getElementById("l-verval").value; if (lv) { zetVerval(lv); var fv = document.getElementById("f-verval"); if (fv) fv.value = lv; }
        zetSleutel(s); fout.textContent = ""; login.hidden = true; document.getElementById("l-pw").value = "";
        zetAlleenLezen(false); haalGepubliceerd(); location.hash = "invoer";
      })
      .catch(function () { fout.textContent = "Geen verbinding met GitHub. Probeer opnieuw."; });
  });
  /* ---------- helpers ---------- */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c); });
    return e;
  }
  function svg(html) { var s = document.createElement("span"); s.innerHTML = html; return s.firstChild; }
  var KEGEL = '<svg class="kegel" viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M20 2c3 0 4.5 2.6 4.5 5.4 0 2.2-1 3.6-1.7 5 2.7 2.7 5.7 7 5.7 12.6 0 6-2.8 10.6-4.6 13H16.1c-1.8-2.4-4.6-7-4.6-13 0-5.6 3-9.9 5.7-12.6-.7-1.4-1.7-2.8-1.7-5C15.5 4.6 17 2 20 2z"/></svg>';
  function heeft(s) { return s.naam.trim() !== ""; }
  // Kijkers zien een verkorte naam (voornaam + eerste letter), de beheerder de volledige naam.
  function toonNaam(n) {
    n = (n || "").trim();
    if (!alleenLezen) return n;
    var d = n.split(/\s+/);
    return d.length < 2 ? n : d[0] + " " + d[1].charAt(0).toUpperCase() + ".";
  }
  function totaal(s) { return (s.s1 || 0) + (s.s2 || 0); }
  function hoogste(s) { return Math.max(s.s1 || 0, s.s2 || 0); }
  function ploegNaam(b) { return b.afdeling.trim() || "Baan " + b.nr; }

  function baanStatus(b) {
    var sp = b.spelers.filter(heeft);
    var beker = sp.filter(function (s) { return s.beker; });
    return {
      spelers: sp, beker: beker,
      zonderMV: sp.filter(function (s) { return !s.mv; }).length,
      spel1: (beker.length ? beker : sp).length > 0 && (beker.length ? beker : sp).every(function (s) { return s.s1 != null; }),
      spel2: (beker.length ? beker : sp).length > 0 && (beker.length ? beker : sp).every(function (s) { return s.s1 != null && s.s2 != null; }),
      bekerOk: beker.length === BEKER
    };
  }

  /* ---------- rangschikkingen ---------- */
  // Bij ex aequo: eerst spel 1 (spelregels), dan hoogste enkele score (wedstrijdblad).
  function vergelijkSpeler(a, b) { return b.tot - a.tot || b.s1 - a.s1 || b.hoog - a.hoog; }
  function spelersLijst(mv) {
    var out = [];
    Object.keys(banen).forEach(function (k) {
      var b = banen[k];
      b.spelers.forEach(function (s) {
        if (!heeft(s) || s.mv !== mv || s.s1 == null) return;
        out.push({ naam: toonNaam(s.naam), baan: b.nr, ploeg: ploegNaam(b), s1: s.s1 || 0, s2: s.s2, tot: totaal(s), hoog: hoogste(s), compleet: s.s2 != null });
      });
    });
    out.sort(vergelijkSpeler);
    markeerGelijk(out, function (a, b) { return a.tot === b.tot && a.s1 === b.s1 && a.hoog === b.hoog; });
    return out;
  }
  function ploegenLijst() {
    var out = [];
    Object.keys(banen).forEach(function (k) {
      var b = banen[k], st = baanStatus(b);
      if (!st.spelers.length) return;
      var t1 = 0, t2 = 0, compleet = st.bekerOk;
      st.beker.forEach(function (s) { t1 += s.s1 || 0; t2 += s.s2 || 0; if (s.s1 == null || s.s2 == null) compleet = false; });
      out.push({ naam: ploegNaam(b), baan: b.nr, s1: t1, s2: t2, tot: t1 + t2, aantal: st.beker.length, ok: st.bekerOk, compleet: compleet,
        spelers: st.beker.map(function (s) { return toonNaam(s.naam); }) });
    });
    out.sort(function (a, b) { return (b.ok - a.ok) || b.tot - a.tot || b.s1 - a.s1; });
    markeerGelijk(out, function (a, b) { return a.ok && b.ok && a.tot === b.tot && a.s1 === b.s1; });
    return out;
  }
  function markeerGelijk(lijst, gelijk) {
    for (var i = 1; i < lijst.length; i++) if (gelijk(lijst[i - 1], lijst[i])) { lijst[i - 1].gelijk = lijst[i].gelijk = true; }
  }
  function fase() {
    var actief = 0, s1 = 0, s2 = 0;
    Object.keys(banen).forEach(function (k) { var st = baanStatus(banen[k]); if (!st.spelers.length) return; actief++; if (st.spel1) s1++; if (st.spel2) s2++; });
    return { actief: actief, s1: s1, s2: s2, eind: actief > 0 && s2 === actief };
  }

  /* ---------- invoer: overzicht ---------- */
  // Oudere edities bekijken in Invoer per baan: alleen lezen, de huidige editie blijft ongewijzigd.
  var invoerJaar = null, invoerArchief = null;
  function inArchief(fn) { return invoerArchief ? metBanen(invoerArchief, fn) : fn(); }
  function tekenInvoerBalk() {
    var balk = document.getElementById("invoer-balk"); if (!balk) return;
    balk.innerHTML = "";
    var oud = invoerArchief != null;
    var s = el("select", { id: "f-invoer-jaar", "aria-label": "Editie", class: "jaarkeuze" });
    edities.slice().sort(function (a, b) { return b - a; }).forEach(function (j) {
      var o = el("option", { value: String(j), text: "Editie " + j + (j === editie ? " (huidige)" : "") });
      if (j === (oud ? invoerJaar : editie)) o.selected = true; s.appendChild(o);
    });
    s.addEventListener("change", function () {
      var j = +s.value;
      if (j === editie) { invoerJaar = null; invoerArchief = null; tekenBanen(); return; }
      laadEditie(j).then(function (b) { invoerJaar = j; invoerArchief = b; tekenBanen(); });
    });
    balk.appendChild(el("div", { class: "fase" }, [el("span", { class: "lint", text: oud ? "Alleen bekijken" : "Invoer" }), s]));
    if (oud) balk.appendChild(el("p", { class: "melding", style: "margin:0", text: "Je bekijkt editie " + invoerJaar + ". Alleen bekijken: wijzigen kan hier niet. Kies editie " + editie + " om verder in te vullen." }));
    var beheer = document.querySelector("#v-invoer .beheer"); if (beheer) beheer.hidden = oud;
  }
  function tekenBanen() {
    if (invoerJaar === editie || edities.indexOf(invoerJaar) < 0) { invoerJaar = null; invoerArchief = null; }
    tekenInvoerBalk();
    inArchief(tekenBanenIntern);
  }
  function tekenBanenIntern() {
    var doos = document.getElementById("banen"); doos.innerHTML = "";
    Object.keys(banen).map(Number).sort(function (a, b) { return a - b; }).forEach(function (nr) {
      var b = banen[nr], st = baanStatus(b), leeg = !st.spelers.length;
      var pillen = el("div", { class: "stappen" });
      if (leeg) pillen.appendChild(el("span", { class: "pil", text: "Nog geen spelers" }));
      else {
        pillen.appendChild(el("span", { class: "pil" + (st.spel1 ? " ok" : ""), text: "Spel 1" }));
        pillen.appendChild(el("span", { class: "pil" + (st.bekerOk ? " ok" : (st.beker.length > BEKER ? " let" : "")), text: "Trofee " + st.beker.length + "/" + BEKER }));
        pillen.appendChild(el("span", { class: "pil" + (st.spel2 ? " ok" : ""), text: "Spel 2" }));
        if (st.zonderMV) pillen.appendChild(el("span", { class: "pil let", text: st.zonderMV + " zonder M/V" }));
      }
      var bekerTot = 0; st.beker.forEach(function (s) { bekerTot += totaal(s); });
      doos.appendChild(el("button", { type: "button", class: "baan" + (leeg ? " leeg" : ""), onclick: function () { location.hash = "baan-" + nr; } }, [
        el("div", { class: "baan-kop" }, [
          el("div", { class: "baannr" }, [el("small", { text: "baan" }), el("b", { text: String(nr) })]),
          el("div", { style: "min-width:0" }, [
            el("h3", { text: b.afdeling.trim() || (leeg ? "Vrij" : "Afdeling nog invullen") }),
            el("div", { class: "sub", text: leeg ? "Klik om spelers in te geven" : st.spelers.length + " spelers" })
          ])
        ]),
        pillen,
        leeg ? null : el("div", { class: "baan-totaal" }, [el("span", { text: "Trofeepunten" }), el("b", { class: "num", text: String(bekerTot) })])
      ]));
    });
  }

  /* ---------- invoer: wedstrijdblad per baan ---------- */
  var open = null, vorigeFocus = null;
  var overlay = document.getElementById("overlay"), paneel = document.getElementById("paneel");
  function openBaan(nr) {
    if (open !== nr) vorigeFocus = document.activeElement;
    open = nr; tekenPaneel();
    overlay.hidden = false; document.body.style.overflow = "hidden";
    var eerste = paneel.querySelector("#f-afd"); if (eerste) eerste.focus();
  }
  function sluitPaneel() {
    if (open == null) return;
    open = null; overlay.hidden = true; document.body.style.overflow = "";
    if (/^#baan-/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search + "#invoer");
    tekenAlles();
    if (vorigeFocus && vorigeFocus.focus) vorigeFocus.focus();
  }
  overlay.addEventListener("click", function (e) { if (e.target === overlay) sluitPaneel(); });
  // Enter springt naar het veld eronder: naam naar volgende naam, spel 1 naar volgende spel 1, enz.
  paneel.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || e.isComposing) return;
    var id = e.target && e.target.id || "", m = /^f-(naam|s1|s2)-(\d+)$/.exec(id), volgende = null;
    if (id === "f-afd") volgende = "f-naam-0";
    else if (m) volgende = +m[2] + 1 < SPELERS ? "f-" + m[1] + "-" + (+m[2] + 1) : null;
    else return;
    e.preventDefault();
    var v = volgende && document.getElementById(volgende);
    if (v) { v.focus(); if (v.select) v.select(); } else e.target.blur();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !overlay.hidden) sluitPaneel(); });

  function scoreVeld(nr, i, sleutel, label) {
    var s = banen[nr].spelers[i];
    var inp = el("input", { type: "number", inputmode: "numeric", min: "0", max: String(MAX_SCORE), step: "1", id: "f-" + sleutel + "-" + i, "aria-label": label + " speler " + (i + 1) });
    if (s[sleutel] != null) inp.value = s[sleutel];
    inp.addEventListener("input", function () {
      var v = inp.value.trim();
      if (v === "") { s[sleutel] = null; inp.classList.remove("fout"); }
      else { var g = Number(v); if (geldig(g)) { s[sleutel] = g; inp.classList.remove("fout"); } else { inp.classList.add("fout"); return; } }
      werkRijBij(nr, i); werkSamenvattingBij(nr); bewaar(nr);
    });
    return inp;
  }
  function werkRijBij(nr, i) {
    var s = banen[nr].spelers[i], t = document.getElementById("t-" + i);
    if (t) t.textContent = (s.s1 != null || s.s2 != null) ? String(totaal(s)) : "";
  }
  function tekenPaneel() {
    inArchief(tekenPaneelIntern);
    if (!invoerArchief) return;
    Array.prototype.forEach.call(paneel.querySelectorAll(".paneel-body input, .paneel-body .mv button"), function (k) { k.disabled = true; });
    var acties = paneel.querySelector(".paneel-acties"); if (acties) acties.hidden = true;
    var soort = paneel.querySelector(".paneel-kop .soort"); if (soort) soort.textContent = "Editie " + invoerJaar + " · alleen bekijken";
  }
  function tekenPaneelIntern() {
    var nr = open, b = banen[nr];
    paneel.innerHTML = "";
    var kop = el("div", { class: "paneel-kop" }, [
      el("button", { type: "button", class: "sluit", text: "Klaar", onclick: sluitPaneel }),
      el("span", { class: "soort", text: "Wedstrijdblad · Guy Jooris Trofee" }),
      el("h2", { id: "paneel-titel", text: "Baan " + nr })
    ]);
    kop.appendChild(svg('<svg class="golf" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0,120 L0,96 C320,40 760,0 1440,64 L1440,120 Z"/></svg>'));

    var afd = el("input", { type: "text", id: "f-afd", autocomplete: "off", placeholder: "Bijvoorbeeld Technische dienst" });
    afd.value = b.afdeling;
    afd.addEventListener("input", function () { b.afdeling = afd.value; bewaar(nr); });
    afd.addEventListener("change", function () { afd.value = b.afdeling = hoofdletters(afd.value.trim()); bewaar(nr); });

    var tbody = el("tbody");
    b.spelers.forEach(function (s, i) {
      var naam = el("input", { type: "text", id: "f-naam-" + i, autocomplete: "off", placeholder: "Naam en voornaam", "aria-label": "Naam speler " + (i + 1) });
      naam.value = s.naam;
      naam.addEventListener("input", function () { s.naam = naam.value; werkSamenvattingBij(nr); bewaar(nr); });
      var mv = el("div", { class: "mv" + (heeft(s) && !s.mv ? " mist" : ""), role: "group", "aria-label": "Geslacht speler " + (i + 1) });
      [["M", "Man"], ["V", "Vrouw"]].forEach(function (o) {
        mv.appendChild(el("button", { type: "button", "aria-pressed": String(s.mv === o[0]), title: o[1], text: o[0], onclick: function (e) {
          s.mv = s.mv === o[0] ? "" : o[0];
          Array.prototype.forEach.call(mv.children, function (k) { k.setAttribute("aria-pressed", String(k.textContent === s.mv)); });
          mv.classList.toggle("mist", heeft(s) && !s.mv);
          werkSamenvattingBij(nr); bewaar(nr);
        } }));
      });
      var bk = el("input", { type: "checkbox", id: "f-bk-" + i });
      bk.checked = s.beker;
      var rij;
      bk.addEventListener("change", function () { s.beker = bk.checked; rij.classList.toggle("beker", s.beker); werkSamenvattingBij(nr); bewaar(nr); });
      rij = el("tr", { class: s.beker ? "beker" : null }, [
        el("td", { class: "nr", text: String(i + 1) }),
        el("td", null, [naam]),
        el("td", null, [mv]),
        el("td", { class: "sc" }, [scoreVeld(nr, i, "s1", "Spel 1")]),
        el("td", { class: "sc" }, [scoreVeld(nr, i, "s2", "Spel 2")]),
        el("td", null, [el("label", { class: "bk", for: "f-bk-" + i }, [bk, el("span", { text: "Trofee" })])]),
        el("td", { class: "tot num", id: "t-" + i })
      ]);
      tbody.appendChild(rij);
    });

    paneel.appendChild(kop);
    paneel.appendChild(el("div", { class: "paneel-body" }, [
      el("div", { class: "veld" }, [el("label", { for: "f-afd", text: "Afdeling of team" }), afd]),
      el("div", { class: "blad-rol" }, [el("table", { class: "blad" }, [
        el("thead", null, [el("tr", null, ["", "Spelersnaam", "M/V", "Spel 1", "Spel 2", "Trofee", "Totaal"].map(function (h, j) { return el("th", { text: h, style: j >= 3 && j !== 5 ? "text-align:right" : null }); }))]),
        tbody
      ])]),
      el("div", { id: "samenvatting" }),
      el("p", { class: "bewaard", id: "bewaard", "aria-live": "polite" }),
      el("div", { class: "paneel-acties", style: "display:flex;flex-wrap:wrap;gap:10px" }, [
        el("button", { type: "button", class: "knop knop-rood", text: "Publiceer uitslag", onclick: function () { publiceer(); } }),
        (function () {
          var k = el("button", { type: "button", class: "knop knop-rand", text: "Baan leegmaken" });
          k.addEventListener("click", function () {
            if (!k.dataset.zeker) { k.dataset.zeker = "1"; k.textContent = "Klik nogmaals: alle namen en scores van baan " + nr + " wissen"; setTimeout(function () { if (k.isConnected && k.dataset.zeker) { delete k.dataset.zeker; k.textContent = "Baan leegmaken"; } }, 5000); return; }
            banen[nr] = legeBaan(nr); bewaar(nr); tekenPaneel(); tekenBanen();
          });
          return k;
        })()
      ]),
      el("p", { class: "klein", style: "margin:0", text: "Duid na spel 1 de 4 spelers aan die meedoen voor de trofee. Hun totaal over beide spellen telt voor de ploeg. Iedereen met M of V dingt mee naar beste speler of speelster." })
    ]));
    b.spelers.forEach(function (_, i) { werkRijBij(nr, i); });
    werkSamenvattingBij(nr);
    var bk = paneel.querySelectorAll("input[type=checkbox]"); bekerSlot(nr, bk);
  }
  function bekerSlot(nr, boxes) {
    var aantal = banen[nr].spelers.filter(function (s) { return s.beker; }).length;
    Array.prototype.forEach.call(boxes || paneel.querySelectorAll("input[type=checkbox]"), function (c) { c.disabled = !c.checked && aantal >= BEKER; });
  }
  function werkSamenvattingBij(nr) {
    var doos = document.getElementById("samenvatting"); if (!doos) return;
    bekerSlot(nr);
    var b = banen[nr], st = baanStatus(b), t1 = 0, t2 = 0;
    st.beker.forEach(function (s) { t1 += s.s1 || 0; t2 += s.s2 || 0; });
    doos.innerHTML = "";
    var meldingen = [];
    if (st.spelers.length && st.zonderMV) meldingen.push(st.zonderMV === 1 ? "Eén speler heeft nog geen M of V en telt nog niet mee voor beste speler of speelster." : st.zonderMV + " spelers hebben nog geen M of V en tellen nog niet mee voor beste speler of speelster.");
    if (st.spel1 && st.beker.length < BEKER) meldingen.push("Duid nog " + (BEKER - st.beker.length) + " speler" + (BEKER - st.beker.length === 1 ? "" : "s") + " aan voor de trofee.");
    var naamloos = b.spelers.filter(function (s) { return !heeft(s) && (s.s1 != null || s.s2 != null || s.beker); }).length;
    if (naamloos) meldingen.push("Er staan scores zonder naam. Die tellen niet mee.");
    doos.appendChild(el("div", { class: "samenvatting" }, [
      el("div", { class: "tegel" }, [el("span", { text: "Trofee spel 1" }), el("b", { class: "num", text: String(t1) })]),
      el("div", { class: "tegel" }, [el("span", { text: "Trofee spel 2" }), el("b", { class: "num", text: String(t2) })]),
      el("div", { class: "tegel rood" }, [el("span", { text: "Trofee totaal (" + st.beker.length + "/" + BEKER + ")" }), el("b", { class: "num", text: String(t1 + t2) })])
    ]));
    if (meldingen.length) doos.appendChild(el("div", { class: "melding", style: "margin-top:10px", text: meldingen.join(" ") }));
    else if (st.spel2 && st.bekerOk) doos.appendChild(el("div", { class: "melding ok", style: "margin-top:10px", text: "Wedstrijdblad volledig ingevuld." }));
  }

  /* ---------- uitslag ---------- */
  var toonAlles = { ploeg: false, M: false, V: false };
  function winnaarKaart(titel, item, hoofd, detail, leegtekst) {
    var k = el("div", { class: "winnaar" + (hoofd ? " hoofd" : "") }, [el("span", { class: "titel", text: titel })]);
    k.appendChild(svg(KEGEL));
    if (!item) { k.appendChild(el("p", { class: "leegtekst", style: "margin:0", text: leegtekst })); return k; }
    if (hoofd) k.appendChild(el("span", { class: "strike", text: hoofd }));
    k.appendChild(el("div", { class: "naam", text: item.naam }));
    k.appendChild(el("div", { class: "score" }, [String(item.tot), el("small", { text: "punten" })]));
    k.appendChild(el("div", { class: "detail", text: detail }));
    return k;
  }
  function rangLijst(lijst, sleutel, maak) {
    var ol = el("ol", { class: "rang" });
    if (!lijst.length) { ol.appendChild(el("li", { class: "leeg", text: "Nog geen scores." })); return ol; }
    var max = toonAlles[sleutel] ? lijst.length : Math.min(10, lijst.length);
    for (var i = 0; i < max; i++) ol.appendChild(maak(lijst[i], i));
    return ol;
  }
  function meerKnop(lijst, sleutel) {
    if (lijst.length <= 10) return null;
    return el("button", { type: "button", class: "knop knop-licht toon-meer", text: toonAlles[sleutel] ? "Toon top 10" : "Toon alle " + lijst.length, onclick: function () { toonAlles[sleutel] = !toonAlles[sleutel]; tekenUitslag(); } });
  }
  function spelerRij(p, i) {
    return el("li", null, [
      el("span", { class: "pos", text: String(i + 1) }),
      el("span", { class: "wie" }, [el("b", null, [p.naam, p.gelijk ? el("span", { class: "gelijk", text: "ex aequo" }) : null]), el("span", { text: p.ploeg + " · baan " + p.baan })]),
      el("span", { class: "pt" }, [el("span",{class:"pt-tot",text:String(p.tot)}), el("small", { class: "num", text: p.s1 + " | " + (p.s2 == null ? "–" : p.s2) })])
    ]);
  }
  function ploegRij(p, i) {
    var li = el("li", { class: (p.ok ? "" : "uit ") + "klik", tabindex: "0", role: "button", "aria-label": "Toon ploeg " + p.naam }, [
      el("span", { class: "pos", text: p.ok ? String(i + 1) : "–" }),
      el("span", { class: "wie" }, [el("b", null, [p.naam, p.gelijk ? el("span", { class: "gelijk", text: "ex aequo" }) : null]),
        el("span", { text: p.ok ? "Baan " + p.baan + " · " + p.spelers.join(", ") : "Baan " + p.baan + " · " + p.aantal + " van 4 spelers aangeduid" })]),
      el("span", { class: "pt" }, [el("span",{class:"pt-tot",text:String(p.tot)}), el("small", { class: "num", text: p.s1 + " | " + p.s2 })])
    ]);
    li.addEventListener("click", function () { toonPloeg(p.baan); });
    li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toonPloeg(p.baan); } });
    return li;
  }
  /* Ploeg bekijken: wie speelt er en hoe staan ze ervoor (alleen lezen). */
  var ploegOpen = null, ploegFocus = null;
  var ploegOverlay = document.getElementById("ploeg-overlay"), ploegPaneel = document.getElementById("ploeg-paneel");
  function toonPloeg(nr) {
    if (ploegOpen == null) ploegFocus = document.activeElement;
    ploegOpen = nr; tekenPloeg();
    ploegOverlay.hidden = false; document.body.style.overflow = "hidden";
    var s = ploegPaneel.querySelector(".sluit"); if (s) s.focus();
  }
  function sluitPloeg() {
    if (ploegOpen == null) return;
    ploegOpen = null; ploegOverlay.hidden = true; document.body.style.overflow = "";
    if (ploegFocus && ploegFocus.focus) ploegFocus.focus();
  }
  ploegOverlay.addEventListener("click", function (e) { if (e.target === ploegOverlay) sluitPloeg(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !ploegOverlay.hidden) sluitPloeg(); });
  function tekenPloeg() {
    if (ploegOpen == null) return;
    var bron = bekeken ? bekeken.banen : banen, b = bron[ploegOpen];
    if (!b) return sluitPloeg();
    var lijst = metBanen(bron, ploegenLijst), p = null, plaats = 0, rang = 0;
    lijst.forEach(function (x) { if (x.ok) rang++; if (x.baan === b.nr) { p = x; plaats = x.ok ? rang : 0; } });
    var st = baanStatus(b);
    var rij = function (s) {
      var tot = (s.s1 || 0) + (s.s2 || 0);
      return el("tr", { class: s.beker ? "trofee" : null }, [
        el("td", null, [el("b", { text: toonNaam(s.naam) }), el("small", { text: s.mv === "M" ? "Man" : s.mv === "V" ? "Vrouw" : "" })]),
        el("td", { text: s.s1 == null ? "–" : String(s.s1) }),
        el("td", { text: s.s2 == null ? "–" : String(s.s2) }),
        el("td", { class: "tot", text: s.s1 == null && s.s2 == null ? "–" : String(tot) })
      ]);
    };
    var opTotaal = function (a, c) { return ((c.s1 || 0) + (c.s2 || 0)) - ((a.s1 || 0) + (a.s2 || 0)); };
    var trofee = st.beker.slice().sort(opTotaal), rest = st.spelers.filter(function (s) { return !s.beker; }).sort(opTotaal);
    var body = [];
    if (trofee.length) { body.push(el("tr", { class: "sectie-rij" }, [el("td", { colspan: "4", text: "Spelen voor de trofee" })])); trofee.forEach(function (s) { body.push(rij(s)); }); }
    if (rest.length) { body.push(el("tr", { class: "sectie-rij" }, [el("td", { colspan: "4", text: trofee.length ? "Overige spelers" : "Spelers" })])); rest.forEach(function (s) { body.push(rij(s)); }); }
    ploegPaneel.innerHTML = "";
    ploegPaneel.appendChild(el("div", { class: "paneel-kop" }, [
      el("button", { type: "button", class: "sluit", text: "Sluiten", onclick: sluitPloeg }),
      el("div", { class: "soort", text: "Baan " + b.nr + (bekeken ? " · editie " + bekeken.jaar : "") }),
      el("h2", { id: "ploeg-titel", text: ploegNaam(b) }),
      svg('<svg class="golf" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0,120 L0,96 C320,40 760,0 1440,64 L1440,120 Z"/></svg>')
    ]));
    ploegPaneel.appendChild(el("div", { class: "paneel-body" }, [
      el("div", { class: "pt-rij" }, [
        el("div", null, [el("span", { text: "Plaats" }), el("b", { text: plaats ? plaats + "e" : "–" })]),
        el("div", null, [el("span", { text: "Spel 1 | 2" }), el("b", { text: p ? p.s1 + " | " + p.s2 : "–" })]),
        el("div", { class: "rood" }, [el("span", { text: "Trofeescore" }), el("b", { text: p ? String(p.tot) : "–" })])
      ]),
      p && !p.ok ? el("div", { class: "melding", text: "Deze ploeg heeft " + p.aantal + " van de 4 trofeespelers aangeduid en telt niet mee voor de trofee." }) : null,
      st.spelers.length ? el("table", { class: "ploegblad" }, [
        el("thead", null, [el("tr", null, ["Speler", "Spel 1", "Spel 2", "Totaal"].map(function (t) { return el("th", { text: t }); }))]),
        el("tbody", null, body)
      ]) : el("p", { class: "klein", text: "Nog geen spelers ingevuld." })
    ]));
  }
  // Rekent op een andere editie door tijdelijk de banen te wisselen.
  function metBanen(andere, fn) { var echt = banen; banen = andere; try { return fn(); } finally { banen = echt; } }
  /* Startpagina: zolang de huidige editie nog geen scores heeft, tellen we af en tonen we de vorige editie. */
  var autoVorige = true, aftelZichtbaar = false;
  function vorigeEditie() { var v = edities.filter(function (j) { return j < editie; }); return v.length ? Math.max.apply(null, v) : 0; }
  function tekenUitslag() {
    aftelZichtbaar = fase().actief === 0;
    if (bekeken && bekeken.auto && !aftelZichtbaar) bekeken = null; // de avond is begonnen: live uitslag tonen
    if (!bekeken && autoVorige && aftelZichtbaar) {
      var v = vorigeEditie();
      if (v) laadEditie(v).then(function (b) {
        if (bekeken || !autoVorige || fase().actief !== 0) return;
        bekeken = { jaar: v, banen: b, auto: true }; tekenUitslag();
      });
    }
    if (bekeken) metBanen(bekeken.banen, tekenUitslagIntern); else tekenUitslagIntern();
  }
  var aftelTimer = null;
  function aftelDoel() {
    var iso = datums[editie]; if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return null;
    var u = /^\d{2}:\d{2}$/.test(uren[editie] || "") ? uren[editie] : "00:00";
    var d = new Date(iso + "T" + u + ":00"); return isNaN(d) ? null : d;
  }
  function aftelKaart() {
    var doel = aftelDoel();
    var datum = doel ? doel.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "Bowlingcompetitie " + editie;
    if (doel && uren[editie]) datum += " · " + uren[editie].replace(":", ".") + " uur";
    var vak = function (id, naam) { return el("div", null, [el("b", { id: id, text: "–" }), el("span", { id: id + "-n", text: naam })]); };
    var kaart = el("div", { class: "aftel" }, [
      el("span", { class: "t", id: "aftel-t", text: "Volgende editie" }),
      el("h2", { text: datum.charAt(0).toUpperCase() + datum.slice(1) }),
      doel ? el("div", { class: "tel", id: "aftel-tel" }, [vak("aftel-d", "dagen"), vak("aftel-u", "uren"), vak("aftel-m", "minuten"), vak("aftel-s", "seconden")]) : null,
      el("p", { id: "aftel-p", text: "De scores verschijnen hier live tijdens de bowlingavond." })
    ]);
    clearInterval(aftelTimer);
    if (doel) { setTimeout(tikAftel, 0); aftelTimer = setInterval(tikAftel, 1000); }
    return kaart;
  }
  function tikAftel() {
    var doel = aftelDoel(), d = document.getElementById("aftel-d");
    if (!doel || !d) { clearInterval(aftelTimer); return; }
    var ms = doel - new Date();
    if (ms <= 0) {
      document.getElementById("aftel-tel").hidden = true;
      document.getElementById("aftel-t").textContent = "Het is zover!";
      document.getElementById("aftel-p").textContent = "Veel spelersgeluk! De eerste scores verschijnen hier zodra ze ingevuld zijn.";
      clearInterval(aftelTimer); return;
    }
    var s = Math.floor(ms / 1000), w = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
    var n = [["dag", "dagen"], ["uur", "uren"], ["minuut", "minuten"], ["seconde", "seconden"]];
    ["d", "u", "m", "s"].forEach(function (k, i) {
      document.getElementById("aftel-" + k).textContent = i ? String(w[i]).padStart(2, "0") : String(w[i]);
      document.getElementById("aftel-" + k + "-n").textContent = n[i][w[i] === 1 ? 0 : 1];
    });
  }
  function laadEditie(jaar) {
    if (jaar === editie) return Promise.resolve(banen);
    if (archief[jaar]) return Promise.resolve(archief[jaar]);
    return haalJson(padVan(jaar)).then(function (d) {
      var b = {}; for (var nr = 1; nr <= AANTAL_BANEN; nr++) b[nr] = normaliseer(nr, d && d.banen ? d.banen[nr] : null);
      if (d) archief[jaar] = b;
      return b;
    });
  }
  function jaarKiezer() {
    if (edities.length < 2) return null;
    var s = el("select", { id: "f-jaar", "aria-label": "Editie", class: "jaarkeuze" });
    edities.slice().sort(function (a, b) { return b - a; }).forEach(function (j) {
      var o = el("option", { value: String(j), text: "Editie " + j }); if (j === (bekeken ? bekeken.jaar : editie)) o.selected = true; s.appendChild(o);
    });
    s.addEventListener("change", function () {
      var j = +s.value;
      if (j === editie) { bekeken = null; autoVorige = false; tekenUitslag(); return; }
      laadEditie(j).then(function (b) { bekeken = { jaar: j, banen: b }; tekenUitslag(); });
    });
    return s;
  }
  function tekenUitslagIntern() {
    var doos = document.getElementById("uitslag-doos"); doos.innerHTML = "";
    var f = fase(), ploegen = ploegenLijst(), M = spelersLijst("M"), V = spelersLijst("V");
    var ploegWin = ploegen.filter(function (p) { return p.ok; })[0];
    if (alleenLezen && geenToegang) {
      doos.appendChild(el("div", { class: "melding", text: "De uitslag kan niet geladen worden." }));
      return;
    }
    var ouder = bekeken && bekeken.jaar !== editie;
    if (aftelZichtbaar) doos.appendChild(aftelKaart());
    var label = ouder ? (bekeken.auto ? "Vorige editie: eindstand " : "Eindstand ") + bekeken.jaar : f.actief === 0 ? "Nog geen scores" : f.eind ? "Eindstand" : f.s2 > 0 ? "Spel 2 bezig" : f.s1 < f.actief ? "Spel 1 bezig" : "Tussenstand na spel 1";
    doos.appendChild(el("div", { class: "balk" }, [
      el("div", { class: "fase" }, [
        el("span", { class: "lint", text: label }),
        jaarKiezer(),
        f.actief && !ouder ? el("span", { class: "klein", text: "Spel 1 ingevuld op " + f.s1 + " van " + f.actief + " banen · spel 2 op " + f.s2 + " van " + f.actief }) : null
      ]),
      el("button", { type: "button", class: "knop knop-rand", id: "b-groot", text: document.body.classList.contains("groot") ? "Gewone weergave" : "Toon op groot scherm", onclick: grootScherm })
    ]));
    var voorlopig = f.eind || ouder ? "" : " (voorlopig)";
    doos.appendChild(el("div", { class: "winnaars" }, [
      winnaarKaart("Guy Jooris Trofee" + voorlopig, ploegWin, voorlopig ? "STRIKE! Aan de leiding" : "STRIKE! Winnaar", ploegWin ? "Baan " + ploegWin.baan + " · " + ploegWin.spelers.join(", ") : "", "Nog geen ploeg met 4 aangeduide spelers."),
      winnaarKaart("Beste speler" + voorlopig, M[0], false, M[0] ? M[0].ploeg + " · " + M[0].s1 + " + " + (M[0].s2 == null ? "…" : M[0].s2) : "", "Nog geen mannelijke speler met een score."),
      winnaarKaart("Beste speelster" + voorlopig, V[0], false, V[0] ? V[0].ploeg + " · " + V[0].s1 + " + " + (V[0].s2 == null ? "…" : V[0].s2) : "", "Nog geen vrouwelijke speler met een score.")
    ]));
    if (ploegOpen != null) setTimeout(tekenPloeg, 0);
    doos.appendChild(el("div", { class: "lijsten" }, [
      el("section", { class: "lijst" }, [el("h3", { style: "font-size:1.1rem", text: "Ploegen" }), rangLijst(ploegen, "ploeg", ploegRij), meerKnop(ploegen, "ploeg")]),
      el("section", { class: "lijst" }, [el("h3", { style: "font-size:1.1rem", text: "Mannen" }), rangLijst(M, "M", spelerRij), meerKnop(M, "M")]),
      el("section", { class: "lijst" }, [el("h3", { style: "font-size:1.1rem", text: "Vrouwen" }), rangLijst(V, "V", spelerRij), meerKnop(V, "V")])
    ]));
  }
  function grootScherm() {
    var aan = !document.body.classList.contains("groot");
    document.body.classList.toggle("groot", aan);
    try {
      if (aan && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
      if (!aan && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    } catch (e) {}
    tekenUitslag();
  }
  document.addEventListener("fullscreenchange", function () { if (!document.fullscreenElement && document.body.classList.contains("groot")) { document.body.classList.remove("groot"); tekenUitslag(); } });

  /* ---------- beheer ---------- */
  function csv() {
    var r = [["Baan", "Afdeling", "Speler", "M/V", "Spel 1", "Spel 2", "Totaal", "Trofee"]];
    Object.keys(banen).map(Number).sort(function (a, b) { return a - b; }).forEach(function (nr) {
      var b = banen[nr];
      b.spelers.forEach(function (s) { if (heeft(s)) r.push([nr, b.afdeling, s.naam.trim(), s.mv, s.s1 == null ? "" : s.s1, s.s2 == null ? "" : s.s2, totaal(s), s.beker ? "x" : ""]); });
    });
    return r.map(function (rij) { return rij.map(function (c) { c = String(c); return /[\t"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join("\t"); }).join("\n");
  }
  var uit = document.getElementById("beheer-uit");
  document.getElementById("b-csv").addEventListener("click", function () {
    var tekst = csv(), knop = this;
    function terug() { uit.innerHTML = ""; var t = el("textarea", { readonly: true, "aria-label": "Alle scores" }); t.value = tekst; uit.appendChild(el("p", { class: "klein", text: "Selecteer en kopieer de tekst hieronder (Ctrl+C) en plak in Excel." })); uit.appendChild(t); t.select(); }
    try { navigator.clipboard.writeText(tekst).then(function () { knop.textContent = "Gekopieerd, plak in Excel"; setTimeout(function () { knop.textContent = "Kopieer alle scores (Excel)"; }, 2200); }, terug); } catch (e) { terug(); }
  });
  function bevestig(knop, vraag, actie) {
    knop.addEventListener("click", function () {
      if (knop.dataset.zeker) { delete knop.dataset.zeker; knop.textContent = knop.dataset.orig; knop.classList.remove("knop-rood"); actie(); return; }
      knop.dataset.orig = knop.textContent; knop.dataset.zeker = "1"; knop.textContent = vraag; knop.classList.add("knop-rood");
      setTimeout(function () { if (knop.dataset.zeker) { delete knop.dataset.zeker; knop.textContent = knop.dataset.orig; knop.classList.remove("knop-rood"); } }, 5000);
    });
  }
  function vervangAlles(nieuw) {
    for (var nr = 1; nr <= AANTAL_BANEN; nr++) { banen[nr] = nieuw(nr); bewaar(nr); }
    tekenAlles();
  }
  bevestig(document.getElementById("b-wis"), "Klik nogmaals: alles wissen", function () { vervangAlles(legeBaan); });
  bevestig(document.getElementById("b-demo"), "Klik nogmaals: huidige gegevens vervangen", function () { vervangAlles(demoBaan); });
  var bEditie = document.getElementById("b-editie");
  function tekenEditieKnop() { if (!bEditie) return; bEditie.textContent = "Nieuwe editie starten (" + (Math.max.apply(null, edities.concat([editie])) + 1) + ")"; }
  bevestig(bEditie, "Klik nogmaals: nieuwe editie starten", function () {
    if (ongepubliceerd) { uit.innerHTML = ""; uit.appendChild(el("p", { class: "fouttekst", text: "Publiceer eerst de scores van " + editie + ", anders gaan ze verloren." })); tekenEditieKnop(); return; }
    var nieuw = Math.max.apply(null, edities.concat([editie])) + 1;
    wisselEditie(nieuw);
    if (edities.indexOf(nieuw) < 0) edities.push(nieuw);
    zetOngepubliceerd(true); tekenAlles(); tekenEditieKnop();
    uit.innerHTML = ""; uit.appendChild(el("p", { class: "melding ok", text: "Editie " + nieuw + " is gestart met lege banen. Klik op Publiceer uitslag zodat iedereen de nieuwe editie ziet. De vorige edities blijven in de erelijst staan." }));
  });

  // Fictieve testgegevens, enkel om de app uit te proberen.
  var VOORN = { M: ["Tom", "Pieter", "Koen", "Jens", "Wout", "Bram", "Lars", "Dries", "Sven", "Ruben", "Joris", "Arne"], V: ["Lies", "Sara", "Eva", "Fien", "Lotte", "Nele", "Hanne", "Ines", "Marie", "Elke", "Kato", "Joke"] };
  var ACHTERN = ["Peeters", "Janssens", "Maes", "Jacobs", "Mertens", "Willems", "Claes", "Goossens", "Wouters", "De Smet", "Dubois", "Hermans", "Aerts", "Lambrechts", "Michiels", "Vermeulen"];
  var DEMO_AFD = ["Test Keuken", "Test Onthaal", "Test Logistiek", "Test Technische dienst", "Test Ergotherapie", "Test Verpleegeenheid A", "Test Verpleegeenheid B", "Test Administratie", "Test ICT", "Test Schoonmaak"];
  function demoBaan(nr) {
    var b = legeBaan(nr);
    if (nr > DEMO_AFD.length) return b;
    b.afdeling = DEMO_AFD[nr - 1];
    var n = 5 + ((nr * 7) % 4);
    for (var i = 0; i < n; i++) {
      var mv = (nr + i) % 2 ? "M" : "V", r = (nr * 31 + i * 17);
      b.spelers[i] = { naam: VOORN[mv][(nr + i * 5) % 12] + " " + ACHTERN[(nr * 3 + i) % ACHTERN.length], mv: mv,
        s1: 60 + (r * 13) % 95, s2: nr <= 7 ? 60 + (r * 29) % 100 : null, beker: i < 4 };
    }
    return b;
  }

  function hoofdletters(t) { return t.split(" ").map(function (w) { return /^(en|van|de)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1); }).join(" "); }

  /* ---------- erelijst ---------- */
  function winnaarsVan(b) {
    return metBanen(b, function () {
      var hoogste = null;
      Object.keys(banen).forEach(function (k) { banen[k].spelers.forEach(function (s) { if (!heeft(s)) return; var h = hoogste_(s); if (h && (!hoogste || h > hoogste.score)) hoogste = { naam: toonNaam(s.naam), score: h }; }); });
      function hoogste_(s) { return Math.max(s.s1 || 0, s.s2 || 0); }
      var spelers = 0; Object.keys(banen).forEach(function (k) { spelers += banen[k].spelers.filter(heeft).length; });
      return { ploeg: ploegenLijst().filter(function (p) { return p.ok; })[0], M: spelersLijst("M")[0], V: spelersLijst("V")[0], hoogste: hoogste, spelers: spelers, eind: fase().eind };
    });
  }
  function ereRij(titel, naam, detail, punten) {
    return el("div", { class: "ere-rij" }, [
      el("span", { class: "ere-titel", text: titel }),
      el("span", { class: "ere-wie" }, [el("b", { text: naam || "–" }), detail ? el("span", { text: detail }) : null]),
      el("span", { class: "ere-pt num", text: punten == null ? "" : String(punten) })
    ]);
  }
  function recordsBlok(rec) {
    function tegel(titel, r) {
      return el("div", { class: "rec-tegel" }, [
        el("span", { class: "ere-titel", text: titel }),
        el("b", { class: "rec-pt num", text: r ? String(r.punten) : "–" }),
        el("span", { class: "klein", text: r ? r.naam + " · " + r.jaar : "" })
      ]);
    }
    return el("section", { class: "records", "aria-label": "Records aller tijden" }, [
      el("div", { class: "ere-kop" }, [el("h3", { text: "Records aller tijden" }), el("span", { class: "klein", text: "sinds editie " + rec.vanaf })]),
      el("div", { class: "rec-raster" }, [tegel("Guy Jooris Trofee", rec.ploeg), tegel("Beste speler", rec.M), tegel("Beste speelster", rec.V), tegel("Hoogste spel", rec.spel)])
    ]);
  }
  function tekenErelijst() {
    var doos = document.getElementById("erelijst-doos");
    var jaren = edities.slice().sort(function (a, b) { return b - a; });
    Promise.all(jaren.map(laadEditie)).then(function (lijsten) {
      doos.innerHTML = "";
      var raster = el("div", { class: "ere-raster" }), rec = {};
      function zet(sleutel, naam, detail, punten, j) { if (punten != null && (!rec[sleutel] || punten >= rec[sleutel].punten)) rec[sleutel] = { naam: naam, detail: detail, punten: punten, jaar: j }; }
      jaren.forEach(function (j, i) {
        var w = winnaarsVan(lijsten[i]);
        if (!w.spelers) return;
        rec.vanaf = j;
        if (w.ploeg) zet("ploeg", w.ploeg.naam, null, w.ploeg.tot, j);
        if (w.M) zet("M", w.M.naam, null, w.M.tot, j);
        if (w.V) zet("V", w.V.naam, null, w.V.tot, j);
        if (w.hoogste) zet("spel", w.hoogste.naam, null, w.hoogste.score, j);
        raster.appendChild(el("article", { class: "ere-kaart" + (j === editie ? " huidig" : "") }, [
          el("div", { class: "ere-kop" }, [el("h3", { text: String(j) }), el("span", { class: "klein", text: w.spelers + " spelers" + (j === editie && !w.eind ? " · nog bezig" : "") })]),
          ereRij("Guy Jooris Trofee", w.ploeg && w.ploeg.naam, w.ploeg && w.ploeg.spelers.join(", "), w.ploeg && w.ploeg.tot),
          ereRij("Beste speler", w.M && w.M.naam, w.M && w.M.ploeg, w.M && w.M.tot),
          ereRij("Beste speelster", w.V && w.V.naam, w.V && w.V.ploeg, w.V && w.V.tot),
          ereRij("Hoogste spel", w.hoogste && w.hoogste.naam, null, w.hoogste && w.hoogste.score)
        ]));
      });
      if (rec.vanaf) doos.appendChild(recordsBlok(rec));
      if (!raster.children.length) doos.appendChild(el("p", { class: "klein", text: "Nog geen uitslagen. Na de eerste bowlingavond verschijnen hier de winnaars." }));
      else doos.appendChild(raster);
    });
  }

  /* ---------- routes ---------- */
  function zetTitels() {
    document.getElementById("titel").textContent = "Bowlingcompetitie " + editie;
    document.getElementById("regels-titel").textContent = "Spelregels editie " + editie;
    document.title = "Bowling AZT " + editie;
    var dz = document.getElementById("datum"), iso = datums[editie];
    var d = iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(iso + "T12:00:00") : null;
    dz.hidden = !d;
    if (d) dz.textContent = d.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function tekenAlles() {
    tekenBanen(); tekenEditieKnop();
    if (!document.getElementById("v-uitslag").hidden) tekenUitslag();
    if (!document.getElementById("v-erelijst").hidden) tekenErelijst();
  }
  function route() {
    var h = location.hash.slice(1), m = alleenLezen ? null : /^baan-(\d+)$/.exec(h);
    var view = h === "spelregels" ? "regels" : h === "erelijst" ? "erelijst" : (h === "uitslag" || alleenLezen) ? "uitslag" : "invoer";
    ["invoer", "uitslag", "erelijst", "regels"].forEach(function (v) {
      document.getElementById("v-" + v).hidden = v !== view;
      document.getElementById("tab-" + v).setAttribute("aria-current", v === view ? "page" : "false");
    });
    if (m && +m[1] >= 1 && +m[1] <= AANTAL_BANEN) openBaan(+m[1]); else if (open != null) sluitPaneel();
    tekenAlles();
  }
  window.addEventListener("hashchange", route);

  /* Na vernieuwen terug naar dezelfde plek: tabblad (hash), editie, open ploeg en scrollpositie. */
  var HERSTEL_KEY = "azt-herstel";
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
  function bewaarStand() {
    try { sessionStorage.setItem(HERSTEL_KEY, JSON.stringify({ hash: location.hash, y: Math.round(window.scrollY), jaar: bekeken ? bekeken.jaar : null, ploeg: ploegOpen })); } catch (e) {}
  }
  var bewaarTimer = null;
  window.addEventListener("scroll", function () { clearTimeout(bewaarTimer); bewaarTimer = setTimeout(bewaarStand, 250); }, { passive: true });
  window.addEventListener("pagehide", bewaarStand);
  window.addEventListener("beforeunload", bewaarStand);
  function herstelStand() {
    var s = null; try { s = JSON.parse(sessionStorage.getItem(HERSTEL_KEY) || "null"); } catch (e) {}
    if (!s || s.hash !== location.hash) return;
    var klaar = s.jaar && s.jaar !== editie && edities.indexOf(s.jaar) >= 0
      ? laadEditie(s.jaar).then(function (b) { bekeken = { jaar: s.jaar, banen: b }; tekenUitslag(); })
      : Promise.resolve();
    klaar.then(function () {
      requestAnimationFrame(function () {
        window.scrollTo(0, s.y || 0);
        if (s.ploeg && !document.getElementById("v-uitslag").hidden) toonPloeg(s.ploeg);
      });
    });
  }
  zetTitels();
  route();
  startDb();
})();

/* Installeer als app */
(function () {
  "use strict";
  var knop = document.getElementById("b-install"), hint = document.getElementById("ios-hint"), uitgesteld = null;
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(function () {});
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  if (standalone) return;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) knop.hidden = false;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); uitgesteld = e; knop.hidden = false; });
  window.addEventListener("appinstalled", function () { knop.hidden = true; });
  knop.addEventListener("click", function () {
    if (uitgesteld) { uitgesteld.prompt(); uitgesteld.userChoice.then(function () { uitgesteld = null; knop.hidden = true; }); }
    else hint.hidden = false;
  });
  document.getElementById("ios-ok").addEventListener("click", function () { hint.hidden = true; });
  hint.addEventListener("click", function (e) { if (e.target === hint) hint.hidden = true; });
})();

/* Strike-animatie: eenmalig per bezoek rolt een bal over de kop en gooit de kegels om. */
(function () {
  "use strict";
  function strike() {
    try { if (sessionStorage.getItem("azt-strike")) return; sessionStorage.setItem("azt-strike", "1"); } catch (e) {}
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var kop = document.querySelector(".kop"), svg = document.querySelector(".kegels");
    if (!kop || !svg || !kop.animate) return;
    var kr = kop.getBoundingClientRect(), sr = svg.getBoundingClientRect();
    if (!sr.width) return;
    var schaal = sr.width / 260, maat = 34 * schaal;
    var bal = document.createElement("div");
    bal.className = "rolbal";
    bal.style.width = bal.style.height = maat + "px";
    bal.style.top = (sr.top - kr.top + 145 * schaal - maat) + "px";
    kop.appendChild(bal);
    var balSvg = svg.querySelector(".bal-svg"); if (balSvg) balSvg.style.opacity = "0";
    var doel = sr.left - kr.left + 130 * schaal - maat / 2, einde = kr.width + 60;
    var heen = bal.animate([{ transform: "translateX(-80px) rotate(0deg)" }, { transform: "translateX(" + doel + "px) rotate(900deg)" }],
      { duration: 1300, easing: "cubic-bezier(.45,.05,.75,.95)", fill: "forwards" });
    heen.onfinish = function () {
      bal.animate([{ transform: "translateX(" + doel + "px) rotate(900deg)" }, { transform: "translateX(" + einde + "px) rotate(1300deg)" }],
        { duration: 650, easing: "ease-in", fill: "forwards" }).onfinish = function () { bal.remove(); };
      var pins = svg.querySelectorAll(".pin");
      Array.prototype.forEach.call(pins, function (pin, i) {
        var g = pin.parentNode.getAttribute("transform").match(/translate\(([-\d.]+),([-\d.]+)\)/);
        var x = +g[1] - 130, y = +g[2];
        var dx = x * 1.6 + (Math.random() * 30 - 10), dy = -(25 + Math.random() * 45) - (110 - y) * 0.2;
        var r = (x >= 0 ? 1 : -1) * (60 + Math.random() * 110);
        pin.animate([
          { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
          { transform: "translate(" + dx * 0.6 + "px," + dy + "px) rotate(" + r * 0.6 + "deg)", opacity: 1, offset: .45 },
          { transform: "translate(" + dx + "px," + (dy + 70) + "px) rotate(" + r + "deg)", opacity: 0 }
        ], { duration: 900 + i * 25, delay: (110 - y) < 0 ? 0 : (y > 100 ? 0 : 40), easing: "ease-out", fill: "forwards" });
      });
      // Kegels terugzetten, zoals de machine op de baan.
      setTimeout(function () {
        Array.prototype.forEach.call(pins, function (pin, i) {
          pin.getAnimations().forEach(function (a) { a.cancel(); });
          pin.animate([{ transform: "translateY(-30px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }],
            { duration: 450, delay: i * 35, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" });
        });
        if (balSvg) balSvg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 350, fill: "forwards" }).onfinish = function () { balSvg.style.opacity = ""; };
      }, 1900);
    };
  }
  if (document.readyState === "complete") setTimeout(strike, 400); else window.addEventListener("load", function () { setTimeout(strike, 400); });
})();

/* Copyrightjaar altijd actueel */
(function () { var j = document.getElementById("copyjaar"); if (j) j.textContent = String(new Date().getFullYear()); })();

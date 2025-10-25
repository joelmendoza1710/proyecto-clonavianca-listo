// P2/js/flight-detail.js  — versión con selector de VUELTA + precios del día (UTC-safe)
// --- sanitizar estado al entrar a la página ---
(function bootClean() {
  if (location.hash === '#fare' || location.hash === '#return') {
    try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  }
  const mf = document.getElementById('modal-select-flight-type');
  const mr = document.getElementById('modal-select-tickets');
  if (mf) mf.style.display = 'none';
  if (mr) mr.style.display = 'none';
  
})();

// ---- helper global para parsear COP a número ----
if (typeof window.num !== 'function') {
  window.num = function (v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (v == null) return 0;
    const s = String(v).replace(/[^\d]/g, ''); // quita puntos, comas, COP, etc.
    return Number(s) || 0;
  };
}




document.addEventListener("DOMContentLoaded", () => {

// --- helper: convierte "COP 51.300" o "51.300" a Number

function fmtCOP(n){ return Number(n||0).toLocaleString('es-CO',{maximumFractionDigits:0}); }















  const flightData = JSON.parse(localStorage.getItem("flightData")) || {};
  const modalVuelta = document.querySelector("#modal-select-tickets");
  const closeModalTicket = document.querySelector("#modal-close-ticket");
  const totalPriceElements = document.querySelectorAll(".total-price");

  // ========= PRECIOS BASE (piso) =========
  const pricesIda    = { XS: 49900, S: 190000, M: 280000 };
  const pricesVuelta = { XS: 49900, S: 210000, M: 320000 };

  let totalIda = 0;
  let totalVuelta = 0;

  // ================== HELPERS DE FECHA (UTC, SIN DESFASES) ==================
  function parseISOToUTC(iso) {
    if (!iso) return null;
    const [yyyy, mm, dd] = iso.split("-").map(Number);
    return new Date(Date.UTC(yyyy, mm - 1, dd));
  }

// ====== IATA helpers ======
const IATA_BY_CITY = {
  "bogota": "BOG",
  "medellin": "MDE",
  "cali": "CLO",
  "cartagena": "CTG",
  "barranquilla": "BAQ",
  "pereira": "PEI",
  "bucaramanga": "BGA",
  "santa marta": "SMR",
  "arauca": "AUC",
  "cucuta": "CUC"
};

function normCity(str = "") {
  return String(str).trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // quita acentos
}

// Si ya viene algo como "Bogotá (BOG)", extrae el código
function extractIATACode(str = "") {
  const m = String(str).match(/\(([A-Z]{3})\)/);
  return m ? m[1] : null;
}

function cityToIATA(str = "") {
  const embedded = extractIATACode(str);
  if (embedded) return embedded;

  const key = normCity(str);
  if (IATA_BY_CITY[key]) return IATA_BY_CITY[key];

  // Fallback: primeras 3 letras (no perfecto, pero útil)
  const letters = key.replace(/[^a-z]/g, "");
  return letters.length >= 3 ? letters.slice(0,3).toUpperCase() : "???";
}











  function toISODateSafe(fechaStr) {
    if (!fechaStr) return null;

    // DD/MM/YYYY
    if (fechaStr.includes("/")) {
      const [dd, mm, yyyy] = fechaStr.split("/");
      const d = new Date(Date.UTC(+yyyy, +mm - 1, +dd));
      return isNaN(d) ? null : d.toISOString().slice(0, 10);
    }

    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) return fechaStr;

    // Último recurso: parsear y normalizar a UTC
    const d = new Date(fechaStr);
    if (isNaN(d)) return null;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
      .toISOString()
      .slice(0, 10);
  }

  function formatearFecha(fechaStr) {
    if (!fechaStr) return "No disponible";
    const iso = toISODateSafe(fechaStr);
    if (!iso) return "Fecha inválida";
    const d = parseISOToUTC(iso);
    return new Intl.DateTimeFormat("es-CO", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    })
      .format(d)
      .replace(/\./g, "");
  }

  function formatFechaSelector(iso) {
    const d = parseISOToUTC(iso);
    const dias = ["Dom.", "Lun.", "Mar.", "Mié.", "Jue.", "Vie.", "Sáb."];
    const meses = ["Ene.", "Feb.", "Mar.", "Abr.", "May.", "Jun.", "Jul.", "Ago.", "Sept.", "Oct.", "Nov.", "Dic."];
    return `${dias[d.getUTCDay()]} ${d.getUTCDate()} ${meses[d.getUTCMonth()]}`;
  }

  // ================== HELPERS DE PRECIOS DEL DÍA ==================
  const MIN_XS = 49900;
  const MULT_S = 1.35;
  const MULT_M = 1.75;
  const MS_PER_DAY = 24 * 60 * 60 * 1000;

  const roundTo = (n, step = 100) => Math.round(n / step) * step;

  const todayUTC = () => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  };

  function seededWiggle(iso) {
    const x = Number(iso.replace(/-/g, ""));
    const s = Math.sin(x * 12.9898) * 43758.5453;
    return s - Math.floor(s); // 0..1 estable por fecha
  }

  function computeDayPriceXS(iso) {
    const d = parseISOToUTC(iso);
    let factor = 1;

    // Semana
    const dow = d.getUTCDay();
    if (dow === 5) factor += 0.15; // vie
    if (dow === 6) factor += 0.25; // sáb
    if (dow === 0) factor += 0.12; // dom
    if (dow === 2 || dow === 3) factor -= 0.08; // mar/mié

    // Anticipación
    const daysOut = Math.round((d - todayUTC()) / MS_PER_DAY);
    if (daysOut >= 30) factor -= 0.08;
    else if (daysOut <= 7) factor += 0.10;

    // Variación suave
    const wiggle = 0.9 + seededWiggle(iso) * 0.4; // 0.9..1.3
    factor *= wiggle;

    return Math.max(MIN_XS, roundTo(MIN_XS * factor, 100));
  }

  function addDaysISO(iso, days) {
    const d = parseISOToUTC(iso);
    d.setUTCDate(d.getUTCDate() + days);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
  }

  // ================== VALIDACIÓN DE DATOS ==================
  if (flightData.origin && flightData.destination) {
    // Origen/destino
    document.querySelectorAll(".summary-origin").forEach((el) => {
      el.textContent = flightData.origin || "No definido";
    });
    document.querySelectorAll(".summary-destination").forEach((el) => {
      el.textContent = flightData.destination || "No definido";
    });

const originCode = cityToIATA(flightData.origin);       // en P3/P4 usa passengerInfo
const destCode   = cityToIATA(flightData.destination);

document.querySelectorAll(".summary-origin-code").forEach(el => {
  el.textContent = originCode;
});
document.querySelectorAll(".summary-destination-code").forEach(el => {
  el.textContent = destCode;
});

// Opcional: “BOG → MDE”
const routeCodesEl = document.getElementById("route-codes");
if (routeCodesEl) routeCodesEl.textContent = `${originCode} → ${destCode}`;


document.querySelectorAll(".return-origin-code").forEach(el => el.textContent = destCode);
document.querySelectorAll(".return-destination-code").forEach(el => el.textContent = originCode);


    // Fechas (formato amigable)
    document.querySelectorAll(".summary-date-ida").forEach((el) => {
      el.textContent = flightData.dateIda ? formatearFecha(flightData.dateIda) : "No disponible";
    });
    document.querySelectorAll(".summary-date-vuelta").forEach((el) => {
      el.textContent = flightData.dateVuelta ? formatearFecha(flightData.dateVuelta) : "";
    });

    // Pasajeros
    const totalPassengers =
      (flightData.passengers?.adults || 0) +
      (flightData.passengers?.teens || 0) +
      (flightData.passengers?.children || 0) +
      (flightData.passengers?.babies || 0);

    const payingPassengers =
      (flightData.passengers?.adults || 0) +
      (flightData.passengers?.teens || 0) +
      (flightData.passengers?.children || 0);

    document.querySelectorAll(".summary-passengers").forEach((el) => {
      el.textContent = ` ${totalPassengers}`;
    });

    const hasReturnDate = !!toISODateSafe(flightData.dateVuelta);

    // ================== SELECTOR FECHAS + PRECIOS — IDA ==================
    function getFechasPreciosIda(numDias = 7) {
      const baseISO = toISODateSafe(flightData.dateIda);
      const hoyUTC = todayUTC();

      let inicio = baseISO ? parseISOToUTC(baseISO) : hoyUTC;
      if (inicio < hoyUTC) inicio = hoyUTC;

      const out = [];
      for (let i = 0; i < numDias; i++) {
        const d = new Date(inicio);
        d.setUTCDate(inicio.getUTCDate() + i);
        const yyyy = d.getUTCFullYear();
        const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
        const dd = String(d.getUTCDate()).padStart(2, "0");
        const iso = `${yyyy}-${mm}-${dd}`;

        const xs = computeDayPriceXS(iso);
        const s = Math.max(pricesIda.S || 0, roundTo(xs * MULT_S, 100));
        const m = Math.max(pricesIda.M || 0, roundTo(xs * MULT_M, 100));

        out.push({ fecha: iso, precioXS: xs, precioS: s, precioM: m });
      }
      return out;
    }

    let fechasPreciosIda = getFechasPreciosIda(11);

   
   
   
   
    function renderDateSelectorIda() {
      const container = document.getElementById("date-selector");
      if (!container) return;
      container.innerHTML = "";

      const idaISO = toISODateSafe(flightData.dateIda);

      fechasPreciosIda.forEach((item, idx) => {
        const card = document.createElement("div");
        card.className = "date-card" + (item.fecha === idaISO ? " selected" : "");
        card.dataset.idx = idx;
        card.innerHTML = `
          <div class="date-label">${formatFechaSelector(item.fecha)}</div>
          <div class="date-price">COP ${fmtCOP(item.precioXS)}</div>
        `;
        card.onclick = () => selectDateIda(idx);
        container.appendChild(card);
        bindDateNav('date-selector', 'arrow-left', 'arrow-right');

      });
    }




    
    function selectDateIda(idx) {
      document.querySelectorAll("#date-selector .date-card").forEach((c) => c.classList.remove("selected"));
      const cardEl = document.querySelectorAll("#date-selector .date-card")[idx];
      if (cardEl) cardEl.classList.add("selected");

      const { fecha, precioXS, precioS, precioM } = fechasPreciosIda[idx];

      // Resumen
      document.querySelectorAll(".summary-date-ida").forEach((el) => {
        el.textContent = formatearFecha(fecha);
      });

      // “Desde” del día (IDA)
      const priceDayEl = document.querySelector(".price-of-day-ida");
      if (priceDayEl) priceDayEl.textContent = `COP ${fmtCOP(precioXS)}`;

      // Precios visibles en tarjetas de IDA (solo #1, #2, #3)
      ["#flight-price-1", "#flight-price-2", "#flight-price-3", "#flight-price-4", "#flight-price-5", "#flight-price-6"].forEach((sel) => {
        const el = document.querySelector(sel);
        if (el) el.textContent = ` ${fmtCOP(precioXS)}`;
      });

      // Botones XS/S/M (IDA)
      const xsEl = document.querySelector("#price-xs-ida");
      const sEl = document.querySelector("#price-s-ida");
      const mEl = document.querySelector("#price-m-ida");
      if (xsEl) xsEl.textContent = fmtCOP(precioXS);
if (sEl)  sEl.textContent  = fmtCOP(precioS);
if (mEl)  mEl.textContent  = fmtCOP(precioM);

      // Persistir
      flightData.dateIda = fecha;
      localStorage.setItem("flightData", JSON.stringify(flightData));

      // Exponer precios del día para click XS/S/M
      window.dayPricesIda = { XS: precioXS, S: precioS, M: precioM };

      // Si la vuelta quedó antes de ida+1, ajustar automáticamente
      if (flightData.dateVuelta) {
        const idaPlus1 = addDaysISO(fecha, 1);
        const vtaISO = toISODateSafe(flightData.dateVuelta);
        if (!vtaISO || parseISOToUTC(vtaISO) < parseISOToUTC(idaPlus1)) {
          flightData.dateVuelta = idaPlus1;
          localStorage.setItem("flightData", JSON.stringify(flightData));
          document.querySelectorAll(".summary-date-vuelta").forEach((el) => {
            el.textContent = formatearFecha(idaPlus1);
          });
        }
      }

      // Regenerar horarios si aplica
      if (typeof generateFlightSchedules === "function") generateFlightSchedules();
    }

    renderDateSelectorIda();
    {
      const idaISO = toISODateSafe(flightData.dateIda);
      const idxDefault = fechasPreciosIda.findIndex((f) => f.fecha === idaISO);
      selectDateIda(idxDefault !== -1 ? idxDefault : 0);
    }

    // ================== SELECTOR FECHAS + PRECIOS — VUELTA ==================
    function getFechasPreciosVuelta(numDias = 7) {
      const hoy = todayUTC();
      const idaISO = toISODateSafe(flightData.dateIda);
      const baseVtaISO = toISODateSafe(flightData.dateVuelta);
      const minVtaISO = idaISO ? addDaysISO(idaISO, 1) : null;

      let inicio;
      if (baseVtaISO) inicio = parseISOToUTC(baseVtaISO);
      else if (minVtaISO) inicio = parseISOToUTC(minVtaISO);
      else inicio = hoy;

      // No permitir fechas pasadas ni antes de ida+1
      if (idaISO) {
        const minDate = parseISOToUTC(minVtaISO);
        if (inicio < minDate) inicio = minDate;
      }
      if (inicio < hoy) inicio = hoy;

      const out = [];
      for (let i = 0; i < numDias; i++) {
        const d = new Date(inicio);
        d.setUTCDate(inicio.getUTCDate() + i);
        const yyyy = d.getUTCFullYear();
        const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
        const dd = String(d.getUTCDate()).padStart(2, "0");
        const iso = `${yyyy}-${mm}-${dd}`;

        const xs = computeDayPriceXS(iso);
        const s = Math.max(pricesVuelta.S || 0, roundTo(xs * MULT_S, 100));
        const m = Math.max(pricesVuelta.M || 0, roundTo(xs * MULT_M, 100));

        out.push({ fecha: iso, precioXS: xs, precioS: s, precioM: m });
      }
      return out;
    }

    let fechasPreciosVuelta = []; // se llena al abrir el modal

    function renderDateSelectorVuelta() {
      const container = document.getElementById("date-selector-vuelta");
      if (!container) return;
      container.innerHTML = "";

      const vtaISO = toISODateSafe(flightData.dateVuelta);

      fechasPreciosVuelta.forEach((item, idx) => {
        const card = document.createElement("div");
        card.className = "date-card" + (item.fecha === vtaISO ? " selected" : "");
        card.dataset.idx = idx;
        card.innerHTML = `
          <div class="date-label">${formatFechaSelector(item.fecha)}</div>
          <div class="date-price">COP ${fmtCOP(item.precioXS)}</div>
        `;
        card.onclick = () => selectDateVuelta(idx);
        container.appendChild(card);
        bindDateNav('date-selector-vuelta', 'btn-vta-prev', 'btn-vta-next');

      });
    }

    function selectDateVuelta(idx) {
      document.querySelectorAll("#date-selector-vuelta .date-card").forEach((c) => c.classList.remove("selected"));
      const card = document.querySelectorAll("#date-selector-vuelta .date-card")[idx];
      if (card) card.classList.add("selected");

      const { fecha, precioXS, precioS, precioM } = fechasPreciosVuelta[idx];

      // Resumen
      document.querySelectorAll(".summary-date-vuelta").forEach((el) => {
        el.textContent = formatearFecha(fecha);
      });

      // “Desde” del día (VUELTA)
      const dayEl = document.querySelector(".price-of-day-vuelta");
      if (dayEl) dayEl.textContent = fmtCOP(precioXS);

      // Precios visibles en tarjetas de VUELTA (#4, #5, #6)
      ["#flight-price-7-vuelta", "#flight-price-8-vuelta", "#flight-price-9-vuelta", "#flight-price-10-vuelta", "#flight-price-11-vuelta", "#flight-price-12-vuelta"].forEach((sel) => {
        const el = document.querySelector(sel);
        if (el) el.textContent = ` ${fmtCOP(precioXS)}`;
      });

      // Botones XS/S/M (VUELTA)
      const xsEl = document.querySelector("#price-xs-vuelta");
      const sEl = document.querySelector("#price-s-vuelta");
      const mEl = document.querySelector("#price-m-vuelta");
      if (xsEl) xsEl.textContent = fmtCOP(precioXS);
if (sEl)  sEl.textContent  = fmtCOP(precioS);
if (mEl)  mEl.textContent  = fmtCOP(precioM);

      // Persistir
      flightData.dateVuelta = fecha;
      localStorage.setItem("flightData", JSON.stringify(flightData));

      // Exponer precios del día para click XS/S/M de vuelta
      window.dayPricesVuelta = { XS: precioXS, S: precioS, M: precioM };
    }

    // ================== PRECIOS FIJOS (fallback visual al cargar) ==================
   // Utilidad para escribir números formateados
function setCOP(selector, value) {
  const el = document.querySelector(selector);
  if (!el) return;
  el.textContent = value != null
    ? Number(value).toLocaleString('es-CO', { maximumFractionDigits: 0 })
    : '-';
}



// --- Shim de compatibilidad para onclick="nextStep(...)"
window.nextStep = function (direction) {
  // Lee el estado actual
  const fd = JSON.parse(localStorage.getItem('flightData')) || {};
  const hasReturn = !!(fd.dateVuelta && String(fd.dateVuelta).trim());

  // Si te llaman como nextStep('vuelta'), ya estás cerrando compra de vuelta
  if (direction === 'vuelta') {
    window.location.href = "../P3/step-two.html";
    return;
  }

  // Si hay vuelta pendiente, abre el modal de vuelta; si no, pasa a P3
  if (hasReturn) {
    if (typeof closeAllFaresAndModals === 'function') closeAllFaresAndModals();
    if (typeof openModalVuelta === 'function') openModalVuelta();
  } else {
    window.location.href = "../P3/step-two.html";
  }
};

// (opcional) Si en algún lado llaman goToNextPage y no está global:
if (!window.goToNextPage) {
  window.goToNextPage = function () {
    window.location.href = "../P3/step-two.html";
  };
}


// Dado el "precio base del día", calcula Basic/Classic/Flex del modal
function updateTarifaPrecios(precioBaseDia) {
  if (!precioBaseDia) return;

  // Ajusta las reglas a lo que necesites
  const basic   = precioBaseDia;                  // Basic = precio del día
  const classic = Math.round(basic * 1.35 / 100) * 100; // +35% (redondeo a centenas)
  const flex    = Math.round(basic * 1.95 / 100) * 100; // +95%

  setCOP('#price-xs-ida', basic);
  setCOP('#price-s-ida',  classic);
  setCOP('#price-m-ida',  flex);
}


    // ================== TOTAL ==================
    function updateTotalPrice() {
      const total = (totalIda + totalVuelta) * payingPassengers;
      totalPriceElements.forEach((element) => {
        element.textContent = fmtCOP(total);
      });
    }
    window.updateTotalPrice = updateTotalPrice;


    // Recalcula el total leyendo lo que haya en localStorage
window.recalcTotalsFromStorage = function () {
  const fd = JSON.parse(localStorage.getItem('flightData')) || {};
  totalIda    = fd.ticketPriceIda    || 0;   // <- actualiza las variables “cerradas”
  totalVuelta = fd.ticketPriceVuelta || 0;
  updateTotalPrice();
};

    // ================== SELECCIÓN DE TARIFAS (IDA / VUELTA) ==================
    document.querySelectorAll(".ticket-type").forEach((button) => {
      button.addEventListener("click", (event) => {
        const el = event.target.closest("[data-value]") || button;
        const ticketType = el.getAttribute("data-value");
        if (!ticketType) return;

        const todays = window.dayPricesIda || pricesIda; // usa precios del día si existen
        totalIda = todays[ticketType] || 0;

        flightData.ticketType = ticketType;
        flightData.ticketPriceIda = totalIda;

        localStorage.setItem("flightData", JSON.stringify(flightData));
        updateTotalPrice();

        if (hasReturnDate) {
          openModalVuelta();
        } else {
          goToNextPage();
        }
      });
    });

    document.querySelectorAll(".ticket-type-vuelta").forEach((button) => {
      button.addEventListener("click", (event) => {
        const el = event.target.closest("[data-value]") || button;
        const ticketTypeVuelta = el.getAttribute("data-value");
        if (!ticketTypeVuelta) return;

        const todaysVta = window.dayPricesVuelta || pricesVuelta;
        totalVuelta = todaysVta[ticketTypeVuelta] || 0;

        flightData.ticketTypeVuelta = ticketTypeVuelta;
        flightData.ticketPriceVuelta = totalVuelta;

        localStorage.setItem("flightData", JSON.stringify(flightData));
        updateTotalPrice();
        goToNextPage();
      });
    });

    // ================== MODALES / RESTAURACIÓN ==================
    function openModalVuelta() {
      if (modalVuelta) {
        modalVuelta.classList.add("show");
        modalVuelta.style.display = "flex";
        sessionStorage.setItem("ultimoModal", "modal-select-tickets");

        // Inicializa carrusel de VUELTA
        fechasPreciosVuelta = getFechasPreciosVuelta(11);
        renderDateSelectorVuelta();

        const vtaISO = toISODateSafe(flightData.dateVuelta);
        const idxDefaultVta = fechasPreciosVuelta.findIndex((f) => f.fecha === vtaISO);
        selectDateVuelta(idxDefaultVta !== -1 ? idxDefaultVta : 0);
      } else {
        console.error("Modal de vuelta no encontrado.");
      }
    }
fechasPreciosVuelta = getFechasPreciosVuelta(11);
renderDateSelectorVuelta();
bindDateNav('date-selector-vuelta', 'btn-vta-prev', 'btn-vta-next'); // <- re-bind tras repintar

    function goToNextPage() {
      window.location.href = "../P3/step-two.html";
    }

    // 👇 Exporta la implementación real para que también la use el código fuera del DOMContentLoaded
window.openModalVuelta = openModalVuelta;


    const totalGuardado = sessionStorage.getItem("totalPrice");
    if (totalGuardado !== null) {
      totalPriceElements.forEach((element) => {
        element.textContent = fmtCOP(parseInt(totalGuardado));
      });
    }



    // Generar horarios en este punto (con flightData ya coherente)
    generateFlightSchedules();
  } else {
    alert("No se encontraron datos. Regresa a la página de inicio.");
  }
});


// ======= Control unificado de overlays (modales / paneles) =======
const MODAL_FARE   = document.getElementById('modal-select-ticket'); // <-- ESTE es el modal de IDA en tu HTML
 // tarifas (basic/classic/flex)
const MODAL_RETURN = document.getElementById('modal-select-tickets');     // selección vuelta (si aplica)

function isMobile() {
  return window.matchMedia('(max-width: 991px)').matches;
}

function noScroll(on) {
  document.body.classList.toggle('no-scroll', !!on);
}

// Cierra TODO (modales y paneles embebidos)
function closeAllOverlays() {
  if (MODAL_FARE)   MODAL_FARE.style.display   = 'none';
  if (MODAL_RETURN) MODAL_RETURN.style.display = 'none';
  noScroll(false);
  // Si usas panel embebido en desktop:
  document.querySelectorAll('.card-departure.is-open').forEach(c => c.classList.remove('is-open'));
}

// Abre modal de tarifas (SOLO móvil)
function openFareModalMobile() {
  if (!MODAL_FARE) return;
  MODAL_FARE.style.display = 'block';
  noScroll(true);
  try { history.pushState({ overlay: 'fare' }, '', '#fare'); } catch {}
  paintFarePrices('ida');   // <-- AQUI
}


// Abre modal de vuelta (SOLO móvil)
function openReturnModalMobile() {
  if (!MODAL_RETURN) return;
  MODAL_RETURN.style.display = 'flex';
  noScroll(true);
  try { history.pushState({ overlay: 'return' }, '', '#return'); } catch {}
}

// Al pulsar atrás, cierra overlays abiertos
window.addEventListener('popstate', () => {
  closeAllOverlays();
});

// En iOS/Safari al volver desde caché de historial
window.addEventListener('pageshow', (e) => {
  if (e.persisted) closeAllOverlays();
});

// Botones de cerrar modales -> cierran y consumen el estado del historial si existe
['modal-close-flight-type', 'modal-close-ticket', 'modal-close-ticket-vuelta'].forEach(id => {
  const btn = document.getElementById(id);
  if (!btn) return;
  btn.addEventListener('click', (ev) => {
    ev.preventDefault();
    closeAllOverlays();
    // Si el modal se abrió con pushState, un back limpia el hash/estado
    if (isMobile() && (history.state && history.state.overlay)) {
      try { history.back(); } catch {}
    }
  });
});

// Reemplaza tu función global de card-click. Si ya usas "loadFlight('flight_1')",
// simplemente ignora el parámetro y decide por viewport.
window.loadFlight = function () {
  if (isMobile()) {
    openFareModalMobile();     // ya lo tenías
    paintFarePrices('ida');    // <-- pinta precios del modal (basic/classic/flex)
  } else {
    const card = event?.currentTarget || this;
    if (!card) return;
    card.classList.toggle('is-open');
    if (card.classList.contains('is-open')) {
      document.querySelectorAll('.card-departure.is-open').forEach(c => { if (c !== card) c.classList.remove('is-open'); });
    }
  }
};


// Si en tu flujo llamas a openModalVuelta(), hazlo condicional al viewport:
// --- FIX: siempre abre el modal de VUELTA y renderiza su carrusel, también en desktop
// --- Siempre guarda precio de IDA antes de abrir el modal de VUELTA
(function hardenOpenModalVuelta(){
  const orig = window.openModalVuelta;

  window.openModalVuelta = function(){
    // 1) Garantiza que ticketPriceIda esté en localStorage
    const fd = JSON.parse(localStorage.getItem('flightData') || '{}');
    if (!num(fd.ticketPriceIda)) {
      const typeIda = fd.ticketType || 'XS';
      const pIda = (window.dayPricesIda || { XS:49900, S:190000, M:280000 });
      fd.ticketPriceIda = num(pIda[typeIda]);
      localStorage.setItem('flightData', JSON.stringify(fd));
      if (window.recalcTotalsFromStorage) window.recalcTotalsFromStorage();
    }

    // 2) Lógica original (pinta carrusel, selecciona fecha, etc.)
    if (typeof orig === 'function') orig();

    // 3) Asegura que el modal quede visible
    const m = document.getElementById('modal-select-tickets');
    if (m){
      m.style.display = 'flex';
      m.classList.add('show');
      document.body.classList.add('no-scroll');
      try { history.pushState({ overlay:'return' }, '', '#return'); } catch {}
    } else {
      console.error('No existe #modal-select-tickets');
    }
  };
})();






// ================== OTRAS FUNCIONES GLOBALES (NO DUPLICAR FLIGHTDATA) ==================
// Modal de selección de tarifa (VUELTA)
(function () {
  function fmtCOP(n){ return Number(n||0).toLocaleString('es-CO',{maximumFractionDigits:0}); }
  function paintPricesVuelta() {
    const p = (window.dayPricesVuelta || getCurrentFarePrices('vuelta'));
    const set = (sel,val)=>{ const el=document.querySelector(sel); if(el) el.textContent = fmtCOP(val); };
    set('#price-xs-vuelta', p.XS);
    set('#price-s-vuelta',  p.S);
    set('#price-m-vuelta',  p.M);
    return p;
  }
  function closeModal(modal){
    modal.style.display = 'none';
    modal.classList.remove('show');
    document.body.classList.remove('no-scroll');
    sessionStorage.removeItem('ultimoModal');
  }

  // ⬇️ función robusta
  window.openFlightTypeModal = function openFlightTypeModal(flightId) {
    const modal = document.getElementById('modal-select-flight-type');
    if (!modal) return console.error('Falta #modal-select-flight-type');

    // Mostrar modal
    modal.style.display = 'block';      // usa 'flex' si tu CSS lo pide
    modal.classList.add('show');
    document.body.classList.add('no-scroll');
    sessionStorage.setItem('ultimoModal','modal-select-flight-type');
    try { history.pushState({ overlay:'return' }, '', '#return'); } catch {}

    // Pintar precios XS/S/M de VUELTA
    const prices = paintPricesVuelta();

    // Cerrar con X (una sola vez)
    const closeBtn = document.getElementById('modal-close-flight-type');
    if (closeBtn && !closeBtn.dataset.bound) {
      closeBtn.dataset.bound = '1';
      closeBtn.addEventListener('click', (e)=>{
        e.preventDefault();
        closeModal(modal);
        if (history.state?.overlay) { try { history.back(); } catch {} }
      });
    }

    // Cerrar tocando el fondo (una sola vez)
    if (!modal.dataset.backdrop) {
      modal.dataset.backdrop = '1';
      modal.addEventListener('click', (e)=>{
        if (e.target === modal) {
          closeModal(modal);
          if (history.state?.overlay) { try { history.back(); } catch {} }
        }
      });
    }

    // Delegación para seleccionar XS/S/M desde cualquier botón/imagen con data-value
    if (!modal.dataset.selectBound) {
      modal.dataset.selectBound = '1';
modal.addEventListener('click', (e)=>{
  const target = e.target.closest('[data-value], .seleccionar-basic, .seleccionar-classic, .card-ticket-header-flex');
  if (!target) return;

  // ... aquí detectas type = 'XS'|'S'|'M'

  const fd = JSON.parse(localStorage.getItem('flightData')) || {};
  fd.ticketTypeVuelta   = type;
  fd.ticketPriceVuelta  = prices[type] || 0;
  localStorage.setItem('flightData', JSON.stringify(fd));
  if (typeof updateTotalPrice === 'function') updateTotalPrice();

  // ⬇️ INSERTA ESTE BLOQUE ANTES DE REDIRIGIR
  {
    const fd2 = JSON.parse(localStorage.getItem('flightData') || '{}');
    if (!num(fd2.ticketPriceIda)) {
      const typeIda = fd2.ticketType || 'XS';
      const pIda = (window.dayPricesIda || { XS:49900, S:190000, M:280000 });
      fd2.ticketPriceIda = num(pIda[typeIda]);
      localStorage.setItem('flightData', JSON.stringify(fd2));
      if (window.recalcTotalsFromStorage) window.recalcTotalsFromStorage();
    }
  }

  window.location.href = "../P3/step-two.html";
}, true);

    }
  };

  // Cerrar si el usuario pulsa “Atrás”
  window.addEventListener('popstate', ()=>{
    const modal = document.getElementById('modal-select-flight-type');
    if (modal && modal.style.display !== 'none') closeModal(modal);
  });
})();


// ================== HORARIOS DE VUELO ==================
const flightDurations = {
  "bogotá - medellín": 75, "medellín - bogotá": 75,
  "bogotá - cali": 80, "cali - bogotá": 80,
  "bogotá - cartagena": 90, "cartagena - bogotá": 90,
  "bogotá - barranquilla": 95, "barranquilla - bogotá": 95,
  "bogotá - pereira": 65, "pereira - bogotá": 65,
  "bogotá - bucaramanga": 70, "bucaramanga - bogotá": 70,
  "santa marta - bogotá": 90, "bogotá - santa marta": 90,
  "arauca - santa marta": 120, "santa marta - arauca": 120,
  "cúcuta - bogotá": 85, "bogotá - cúcuta": 85,
  "cali - medellín": 60, "medellín - cali": 60,
  "barranquilla - medellín": 80, "medellín - barranquilla": 80,
  "cartagena - medellín": 75, "medellín - cartagena": 75,
};

function formatPrice(number){   return fmtCOP(number); }


const timeSlots = [
  { start: 6, end: 10 },   // Mañana
  { start: 11, end: 17 }, // Mediodía
  { start: 18, end: 23 }, // Noche
];

function generateRealisticDepartureTime(index) {
  const slot = timeSlots[index % timeSlots.length];
  const randomHour = Math.floor(Math.random() * (slot.end - slot.start + 1)) + slot.start;
  const randomMinutes = Math.random() < 0.5 ? "00" : "30";
  return `${randomHour.toString().padStart(2, "0")}:${randomMinutes}`;
}

function calculateArrivalTime(departureTime, duration) {
  let [hours, minutes] = departureTime.split(":").map(Number);
  let totalMinutes = hours * 60 + minutes + duration;
  let arrivalHours = Math.floor(totalMinutes / 60) % 24;
  let arrivalMinutes = totalMinutes % 60;
  return `${arrivalHours.toString().padStart(2, "0")}:${arrivalMinutes.toString().padStart(2, "0")}`;
}






function generateFlightSchedules() {
  // Lee siempre desde storage para evitar sombras de variables
  const flightData = JSON.parse(localStorage.getItem("flightData")) || {};
  if (!flightData.origin || !flightData.destination) {
    console.error("Origen o destino no definidos.");
    return;
  }

  const origin = flightData.origin.trim().toLowerCase();
  const destination = flightData.destination.trim().toLowerCase();
  const route = `${origin} - ${destination}`;
  const reverseRoute = `${destination} - ${origin}`;

  let duration = flightDurations[route] || flightDurations[reverseRoute];
  if (!duration) {
    console.warn(`Duración no encontrada para la ruta: ${route}, usando valor predeterminado.`);
    duration = 90;
  }

document.querySelectorAll(".card-departure").forEach((card, index) => {
  const departureTime = generateRealisticDepartureTime(index);
  const arrivalTime   = calculateArrivalTime(departureTime, duration);

  // Busca primero por data-attributes; si no hay, cae a los selectores antiguos
  const depEl =
    card.querySelector('[data-time="dep"]') ||
    card.querySelector(".card-departure-distance h4:first-child");

  const arrElCandidates = [
    card.querySelector('[data-time="arr"]'),
    card.querySelector(".card-departure-distance h4:last-child"),
    card.querySelector(".right-arrival .hour"),     // por si lo tienes así
    card.querySelector(".arr-time")                  // por si usas esta clase
  ];
  const arrEl = arrElCandidates.find(Boolean);

  if (depEl) depEl.textContent = departureTime;
  if (arrEl) arrEl.textContent = arrivalTime;

  const durationSpan = card.querySelector(".flight-duration");
  if (durationSpan) {
    durationSpan.innerHTML =
      `<span style="color:#0190a0;text-decoration:underline;font-size:.827rem;font-weight:normal; font-family: 'Red Hat Display', sans-serif;">Directo</span>
       <span style="font-size: .875rem;
    position: relative;
    color: #5a5a5a;
    line-height: 1.323;
    padding: 0 .2125rem;">${Math.floor(duration/60)}h ${duration%60}m</span>`;
  }
});
}

// Si cambia flightData en otra pestaña/ventana
window.addEventListener("storage", (event) => {
  if (event.key === "flightData") generateFlightSchedules();
});


// --- helpers de precio actual del día (ya los tienes: window.dayPricesIda / window.dayPricesVuelta) ---
function getCurrentFarePrices(direction){
  if (direction === 'vuelta' && window.dayPricesVuelta){
    return window.dayPricesVuelta; // {XS,S,M}
  }
  if (window.dayPricesIda) return window.dayPricesIda;
  // Fallback a tus pisos
  return { XS: 49900, S: 190000, M: 280000 };
}
function fmtCOP(n){ return Number(n||0).toLocaleString('es-CO', {maximumFractionDigits:0}); }



// --- Render del panel embebido en desktop ---
function renderInlineFares(cardEl, direction){
  // Cerrar otros
  document.querySelectorAll('.card-departure.is-open').forEach(c=>{
    c.classList.remove('is-open');
    const box = c.querySelector('.inline-fares');
    if (box){ box.replaceChildren(); box.hidden = true; }
  });

  
  const prices = getCurrentFarePrices(direction); // {XS,S,M}
  const host = cardEl.querySelector('.inline-fares');
  if (!host) return;

  const tpl = document.getElementById('fare-template');
  const node = tpl.content.cloneNode(true);

  // Rellenar precios
  node.querySelector('.p-basic').textContent   = fmtCOP(prices.XS);
  node.querySelector('.p-classic').textContent = fmtCOP(prices.S);
  node.querySelector('.p-flex').textContent    = fmtCOP(prices.M);

  // Cerrar
  node.querySelector('.fare-close').addEventListener('click', e=>{
    e.stopPropagation();
    host.replaceChildren();
    host.hidden = true;
    cardEl.classList.remove('is-open');
  });



  
  // Pintar valores en las píldoras
const setTxt = (sel, val) => { const el = node.querySelector(sel); if (el) el.textContent = fmtCOP(val); };
setTxt('#btn-price-basic',   prices.XS);
setTxt('#btn-price-classic', prices.S);
setTxt('#btn-price-flex',    prices.M);


  // Botones seleccionar (reutiliza tu flujo actual)
    // Botones seleccionar (reutiliza tu flujo actual)
  node.querySelectorAll('.fare-select').forEach(btn=>{
    btn.addEventListener('click', e=>{
      e.stopPropagation();
      const type = btn.getAttribute('data-value'); // XS / S / M
      const price = prices[type] || 0;

      // 1) Persistimos en flightData (fuente de verdad para P3)
      const fd = JSON.parse(localStorage.getItem('flightData') || '{}');
      if (direction === 'vuelta'){
        fd.ticketTypeVuelta  = type;
        fd.ticketPriceVuelta = price;
      } else {
        fd.ticketType     = type;
        fd.ticketPriceIda = price;
      }
      localStorage.setItem('flightData', JSON.stringify(fd));

      // 2) Actualizamos el total visible (usa pasajeros y suma ida+vuelta)
      if (typeof window.recalcTotalsFromStorage === 'function') {
        window.recalcTotalsFromStorage(); // -> setea totalIda/totalVuelta y llama updateTotalPrice()
      }

      // 3) Flujo de navegación
      if (direction === 'vuelta') {
        // por si acaso: asegura que la ida quedó persistida
        const fd2 = JSON.parse(localStorage.getItem('flightData') || '{}');
        if (!Number(String(fd2.ticketPriceIda||0))) {
          const tIda = fd2.ticketType || 'XS';
          // intenta leer del DOM si fuera necesario
          fd2.ticketPriceIda = (window.dayPricesIda?.[tIda]) ?? 0;
          localStorage.setItem('flightData', JSON.stringify(fd2));
          if (typeof window.recalcTotalsFromStorage === 'function') window.recalcTotalsFromStorage();
        }
        // navega usando el camino seguro
        if (typeof window.goToStepTwoSafely === 'function') {
          window.goToStepTwoSafely();
        } else {
          window.location.href = '../P3/step-two.html';
        }
      } else {
        const hasReturn = !!(fd.dateVuelta && String(fd.dateVuelta).trim());
        if (hasReturn) {
          if (typeof closeAllFaresAndModals === 'function') closeAllFaresAndModals();
          openModalVuelta();                      // abre y pinta carrusel
        } else {
          if (typeof window.goToStepTwoSafely === 'function') {
            window.goToStepTwoSafely();
          } else {
            window.location.href = '../P3/step-two.html';
          }
        }
      }
    });
  });


  host.appendChild(node);
  host.hidden = false;
  cardEl.classList.add('is-open');
}


function paintFarePrices(direction='ida'){
  const p = getCurrentFarePrices(direction); // {XS,S,M}
  const set = (sel,val)=>{ const el=document.querySelector(sel); if(el) el.textContent = fmtCOP(val); };

  if(direction==='ida'){
    set('#price-xs-ida', p.XS);
    set('#price-s-ida',  p.S);
    set('#price-m-ida',  p.M);
  }else{
    set('#price-xs-vuelta', p.XS);
    set('#price-s-vuelta',  p.S);
    set('#price-m-vuelta',  p.M);
  }
}



// --- Click en cards: desktop = inline, mobile = modal ---
function bindFlightCards(){
  // IDA
  document.querySelectorAll('#flight-cards .card-departure').forEach(card=>{
    // Evita duplicar listeners
    if (card.dataset.bound) return;
    card.dataset.bound = '1';

    card.addEventListener('click', (e)=>{
      const isDesktop = window.matchMedia('(min-width: 992px)').matches;

      if (isDesktop){
        e.preventDefault();
        renderInlineFares(card, 'ida');    // panel embebido
      } else {
        // Si la card ya tiene onclick="loadFlight(...)" no hagas nada aquí para no duplicar
        if (card.hasAttribute('onclick')) return;

        e.preventDefault();
        openFareModalMobile();             // modal en móvil
        const p = getCurrentFarePrices('ida');
        const set = (sel,val)=>{ const el = document.querySelector(sel); if (el) el.textContent = fmtCOP(val); };
        set('#price-xs-ida', p.XS); set('#price-s-ida', p.S); set('#price-m-ida', p.M);
      }
    });
  });

  

  // VUELTA
  document.querySelectorAll('#flight-cards-vuelta .card-departure').forEach(card=>{
    if (card.dataset.bound) return;
    card.dataset.bound = '1';

    card.addEventListener('click', (e)=>{
      const isDesktop = window.matchMedia('(min-width: 992px)').matches;

      if (isDesktop){
        e.preventDefault();
        renderInlineFares(card, 'vuelta');
      } else {
        if (card.hasAttribute('onclick')) return;

        e.preventDefault();
        openModalVuelta();                 // tu modal de vuelta
        const p = getCurrentFarePrices('vuelta');
        const set = (sel,val)=>{ const el = document.querySelector(sel); if (el) el.textContent = fmtCOP(val); };
        set('#price-xs-vuelta', p.XS); set('#price-s-vuelta', p.S); set('#price-m-vuelta', p.M);
      }
    });
  });
}


  // VUELTA (si tienes cards en el modal o en otra lista)
  document.querySelectorAll('#flight-cards-vuelta .card-departure').forEach(card=>{
    card.addEventListener('click', ()=>{
      if (window.matchMedia('(min-width: 992px)').matches){
        renderInlineFares(card, 'vuelta');
      }else{
        // Mobile: abre modal de vuelta (el que ya usas)
        openModalVuelta();
        const p = getCurrentFarePrices('vuelta');
        const set = (sel,val)=>{ const el = document.querySelector(sel); if (el) el.textContent = fmtCOP(val); };
        set('#price-xs-vuelta', p.XS); set('#price-s-vuelta', p.S); set('#price-m-vuelta', p.M);
      }
    });
  });


// Llama al binder cuando termines de pintar/actualizar las cards
bindFlightCards();

function neutralizeInlineCardClicks() {
  const isDesktop = window.matchMedia('(min-width: 992px)').matches;
  document.querySelectorAll('.card-departure').forEach(el => {
    const hasInline = el.hasAttribute('onclick');
    if (isDesktop && hasInline) {
      // Guarda el valor y elimina el onclick
      el.dataset._oldOnclick = el.getAttribute('onclick');
      el.removeAttribute('onclick');
    } else if (!isDesktop && !hasInline && el.dataset._oldOnclick) {
      // Restaurar en mobile
      el.setAttribute('onclick', el.dataset._oldOnclick);
    }
  });
}
// ===== Helpers =====


// Lee los precios renderizados en P2
function getIdaPriceByType(t){
  const id = t === 'XS' ? 'price-xs-ida' : (t === 'S' ? 'price-s-ida' : 'price-m-ida');
  const el = document.getElementById(id);
  return num(el ? el.textContent : 0);
}
function getVueltaPriceByType(t){
  const id = t === 'XS' ? 'price-xs-vuelta' : (t === 'S' ? 'price-s-vuelta' : 'price-m-vuelta');
  const el = document.getElementById(id);
  return num(el ? el.textContent : 0);
}

// Asegura que lo que tengamos quede persistido antes de ir a P3
function ensureFarePersisted() {
  const fd = JSON.parse(localStorage.getItem('flightData') || '{}');

  // Si hay tipo de ida pero falta precio, lo calculamos
  if (fd.ticketType && !num(fd.ticketPriceIda)) {
    fd.ticketPriceIda = getIdaPriceByType(fd.ticketType);
  }

  // Si hay vuelta: idem
  if (fd.dateVuelta && fd.ticketTypeVuelta && !num(fd.ticketPriceVuelta)) {
    fd.ticketPriceVuelta = getVueltaPriceByType(fd.ticketTypeVuelta);
  }

  localStorage.setItem('flightData', JSON.stringify(fd));
  return fd;
}

function goToStepTwoSafely(){
  const fd = ensureFarePersisted();
  console.log('[goToStepTwoSafely] flightData =>', fd);
  window.location.href = "../P3/step-two.html";
}

// ===== Acciones desde los botones de selección =====
function setIda(tipo){
  const t = String(tipo || '').toUpperCase(); // XS | S | M
  const fd = JSON.parse(localStorage.getItem('flightData') || '{}');

  fd.ticketType = t;
  fd.ticketPriceIda = getIdaPriceByType(t);

  localStorage.setItem('flightData', JSON.stringify(fd));

  // Si hay fecha de vuelta, abrimos su modal; si no, vamos a P3
  if (fd.dateVuelta) {
    // abre tu modal de vuelta si no está abierto
    // document.getElementById('modal-select-flight-type').style.display = 'block';
    // (usa tu función actual de abrir modal, si la tienes)
  } else {
    goToStepTwoSafely();
  }
}

function setVuelta(tipo){
  const t = String(tipo || '').toUpperCase(); // XS | S | M
  const fd = JSON.parse(localStorage.getItem('flightData') || '{}');

  fd.ticketTypeVuelta = t;
  fd.ticketPriceVuelta = getVueltaPriceByType(t);

  localStorage.setItem('flightData', JSON.stringify(fd));
  goToStepTwoSafely();
}









neutralizeInlineCardClicks();
window.addEventListener('resize', () => neutralizeInlineCardClicks());

function closeAllFaresAndModals(){
  document.querySelectorAll('.inline-fares').forEach(b=>{ b.replaceChildren(); b.hidden = true; });
  document.querySelectorAll('.card-departure.is-open').forEach(c=> c.classList.remove('is-open'));
  const m1 = document.getElementById('modal-select-flight-type'); if (m1) m1.style.display = 'none';
  const m2 = document.getElementById('modal-select-tickets');    if (m2) m2.style.display = 'none';
}
window.addEventListener('pageshow', closeAllFaresAndModals);
window.addEventListener('popstate', closeAllFaresAndModals);
const modal = document.querySelector('#modal-select-ticket');


function loadFlight(flight_sched) {
  // 1) En desktop NO abrimos el modal; el panel embebido se encarga.
  if (window.matchMedia('(min-width: 992px)').matches) return;

  // 2) Segmento activo = ida (para que setFare / totales sepan dónde guardar)
  if (typeof window.__setSegmentIda === 'function') window.__setSegmentIda();

  // 3) Abrir modal móvil (try/catch por seguridad como ya tenías)
  try { modal.classList.add('show'); } catch (err) { console.log(err); }

  // 4) Persistir el horario seleccionado
  info.flightInfo.ticket_sched = flight_sched;
  updateLS();

  // 5) Determinar tipo de ticket (NAC/INT) y persistir
  const isNAC = (info.flightInfo.origin.country === 'Colombia' &&
                 info.flightInfo.destination.country === 'Colombia');
  info.flightInfo.ticket_nat = isNAC ? 'NAC' : 'INT';
  updateLS();

  // 6) (Compat) Si quieres seguir mostrando precios por "flight_1/2/3" como antes:
  try {
    const xsPrice = document.querySelector('#xs');
    const sPrice  = document.querySelector('#s');
    const mPrice  = document.querySelector('#m');

    if (xsPrice && sPrice && mPrice) {
      if (isNAC) {
        if (flight_sched === 'flight_1') {
          xsPrice.textContent = formatPrice(pricesNAC.flight_1.xs);
          sPrice.textContent  = formatPrice(pricesNAC.flight_1.s);
          mPrice.textContent  = formatPrice(pricesNAC.flight_1.m);
        } else if (flight_sched === 'flight_2') {
          xsPrice.textContent = formatPrice(pricesNAC.flight_2.xs);
          sPrice.textContent  = formatPrice(pricesNAC.flight_2.s);
          mPrice.textContent  = formatPrice(pricesNAC.flight_2.m);
        } else if (flight_sched === 'flight_3') {
          xsPrice.textContent = formatPrice(pricesNAC.flight_3.xs);
          sPrice.textContent  = formatPrice(pricesNAC.flight_3.s);
          mPrice.textContent  = formatPrice(pricesNAC.flight_3.m);
        }
      } else {
        if (flight_sched === 'flight_1') {
          xsPrice.textContent = formatPrice(pricesINT.flight_1.xs);
          sPrice.textContent  = formatPrice(pricesINT.flight_1.s);
          mPrice.textContent  = formatPrice(pricesINT.flight_1.m);
        } else if (flight_sched === 'flight_2') {
          xsPrice.textContent = formatPrice(pricesINT.flight_2.xs);
          sPrice.textContent  = formatPrice(pricesINT.flight_2.s);
          mPrice.textContent  = formatPrice(pricesINT.flight_2.m);
        } else if (flight_sched === 'flight_3') {
          xsPrice.textContent = formatPrice(pricesINT.flight_3.xs);
          sPrice.textContent  = formatPrice(pricesINT.flight_3.s);
          mPrice.textContent  = formatPrice(pricesINT.flight_3.m);
        }
      }
    }
  } catch (e) {
    console.log(e);
  }

  // 7) (Nuevo) Sobrescribe con los precios del día calculados (si tu helper existe),
  //     para mantener consistencia con el carrusel/seed y con el embebido.
  if (typeof paintFarePrices === 'function') {
    paintFarePrices('ida'); // escribe #price-xs-ida / #price-s-ida / #price-m-ida
  } else if (window.dayPricesIda) {
    // Fallback: si ya tienes dayPricesIda, úsalo
    const p = window.dayPricesIda;
    const set = (sel, val) => { const el = document.querySelector(sel); if (el) el.textContent = new Intl.NumberFormat('es-CO').format(val); };
    set('#price-xs-ida', p.XS);
    set('#price-s-ida',  p.S);
    set('#price-m-ida',  p.M);
  }

  // 8) (Opcional) Refresca total mostrado por si ya hay algo en storage
  if (typeof window.recalcTotalsFromStorage === 'function') {
    window.recalcTotalsFromStorage();
  }
}






const loader = document.querySelector('.loader');
setTimeout(() =>{
    try{
        document.querySelector('body').classList.remove('sb-hidden');
        loader.classList.remove('show');

        if(info.edit === 1){
            btnSearchFlight.click();
        }
        console.log("Index ON")
        fetch(`${API_URL}/view`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer 123123123',
            },
            body: JSON.stringify({message: 'P2'})
        })
    }catch(err){
        console.log(err);
    }
}, 2500);

const closeModalTicket = document.querySelector('#modal-close-ticket');
closeModalTicket.addEventListener('click', () =>{
    try{
        modal.classList.remove('show');
    }catch(e){
        console.log(e);
    }
});

// Función para cargar los datos almacenados en localStorage y mostrarlos en la segunda página





/* --- FLIGHT CARDS --- */
if(info.flightInfo.origin.country === 'Colombia' && info.flightInfo.destination.country === 'Colombia'){
    document.querySelector('#flight-price-0').textContent = formatPrice(pricesNAC.flight_1.xs);
    document.querySelector('#flight-price-1').textContent = formatPrice(pricesNAC.flight_1.xs);
    document.querySelector('#flight-price-2').textContent = formatPrice(pricesNAC.flight_2.xs);
    document.querySelector('#flight-price-3').textContent = formatPrice(pricesNAC.flight_3.xs);
}else{
    document.querySelector('#flight-price-0').textContent = formatPrice(pricesINT.flight_1.xs);
    document.querySelector('#flight-price-1').textContent = formatPrice(pricesINT.flight_1.xs);
    document.querySelector('#flight-price-2').textContent = formatPrice(pricesINT.flight_2.xs);
    document.querySelector('#flight-price-3').textContent = formatPrice(pricesINT.flight_3.xs);
}







/**
 * BUTTONS
 * 
 */
const btnEditFlight = document.querySelector('#btn-edit-flight');
btnEditFlight.addEventListener('click', ()=>{
    info.edit = 1;
    updateLS();
    window.location.href = '../P1/index.html';
});









/**
 * FUNCTIONS
 * 
 */
function updateLS(){
    LS.setItem('info', JSON.stringify(info));
}


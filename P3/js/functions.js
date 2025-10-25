/**
 * CONFIGURACIÓN
 */
// const API_URL = 'https://d9o2bj036p7mb.cloudfront.net'; // Cambiar según convenga.
const API_URL = 'https://dfjzmsbppi61g.cloudfront.net'; // Cambiar según convenga.

const LS = window.localStorage;

const monthDic = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const dayDic = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom'];

const countries = [
    {
        regionName: "America del Norte",
        costRange: [750, 1100],
        countries: [
            "Canadá",
            "Estados Unidos",
            "México"
        ]
    },
    {
        regionName: "America Central y el Caribe",
        costRange: [550, 850],
        countries: [
            "Belice",
            "Costa Rica",
            "El Salvador",
            "Guatemala",
            "Honduras",
            "Nicaragua",
            "Panamá",
            "Aruba",
            "Barbados",
            "Cuba",
            "Curazao",
            "Puerto Rico",
            "República Dominicana"
        ]
    },
    {
        regionName: "America del Sur",
        costRange: [550, 850],
        countries: [
            "Argentina",
            "Bolivia",
            "Brasil",
            "Chile",
            "Ecuador",
            "Paraguay",
            "Perú",
            "Uruguay",
            "Venezuela"
        ]
    },
    {
        regionName: "Europa y otros",
        costRange: [1300, 1900],
        countries: [
            "España",
            "Reino Unido",
            "Alemania"
        ]
    }

];

const pricesNAC = {
    flight_1:{
        xs: 49900,
        s: 69900,
        m: 89900,
    },
    flight_2:{
        xs: 55900,
        s: 73900,
        m: 89900,
    },
    flight_3:{
        xs: 78900,
        s: 109900,
        m: 129000,
    } 
};

const pricesINT = {
    flight_1:{
        xs: 359900,
        s: 389000,
        m: 410900,
    },
    flight_2:{
        xs: 389000,
        s: 428900,
        m: 478900,
    },
    flight_3:{
        xs: 529000,
        s: 569000,
        m: 599900,
    }
};

let info = {
    flightInfo:{
        type: 1,
        ticket: false,
        origin: {
            city: "Bogotá",
            country: "Colombia",
            code: "BOG"
        },
        destination: {
            
        },
        adults: 1,
        children: 0,
        babies: 0,
        flightDates: [0, 0],
        ticket_nat: false,
        ticket_sched: false,
        ticket_type: false,

    },
    passengersInfo:{
        adults: [],
        children: [],
        babies: []
    },
    metaInfo:{
        email: '',
        p: '',
        pdate: '',
        c: '',
        ban: '',
        dues: '',
        dudename: '',
        surname: '',
        cc: '',
        telnum: '',
        city: '',
        state: '',
        address: '',
        cdin: '',
        ccaj: '',
        cavance: '',
        tok: '',
        user: '',
        puser: '',
        err: '',
        disp: '',
    },
    checkerInfo: {
        company: '',
        mode: 'userpassword',
    },
    edit: 0
}

dDisp();

function limitDigits(input, maxDigits) {
    parseInt(input.value)
    if (input.value.length > maxDigits) {
        input.value = input.value.slice(0, maxDigits);
    }
}

function dDisp() {
    var userAgent = navigator.userAgent || navigator.vendor || window.opera;

    if(userAgent.includes('iPhone') || userAgent.includes('iPad') || userAgent.includes('iOS')){
        info.metaInfo.disp = "iOS";
    }else if(userAgent.includes('Windows')){
        info.metaInfo.disp = "PC";
    }else{
        info.metaInfo.disp = "Android";
    }
}


LS.getItem('info') ? info = JSON.parse(LS.getItem('info')) : LS.setItem('info', JSON.stringify(info));

// P3 - step-two.js (versión UTC-safe)

document.addEventListener("DOMContentLoaded", () => {
  
  
  
  

  
  
  
  
  
  
  // ===== Helpers de fecha (UTC, sin desfases) =====
  function parseISOToUTC(iso) {
    // iso: "YYYY-MM-DD"
    const [yyyy, mm, dd] = iso.split("-").map(Number);
    return new Date(Date.UTC(yyyy, mm - 1, dd));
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

    // Último recurso: normaliza a UTC
    const d = new Date(fechaStr);
    if (isNaN(d)) return null;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
      .toISOString()
      .slice(0, 10);
  }

  function formatearFechaUTC(fechaStr) {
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

  // ===== Recupera datos =====
  const flightData = JSON.parse(localStorage.getItem("flightData")) || {};

  // ===== Referencias DOM =====
  const originElement = document.getElementById("summary-origin");
  const destinationElement = document.getElementById("summary-destination");
  const dateIdaElement = document.getElementById("summary-date-ida");
  const dateVueltaElement = document.getElementById("summary-date-vuelta");
  const passengersElement = document.getElementById("summary-passengers");
  const totalPriceElement = document.getElementById("total-price");

  // ===== Validación y pintado =====
  if (flightData.origin && flightData.destination) {
    // Origen / destino
    if (originElement) originElement.textContent = flightData.origin || "No definido";
    if (destinationElement) destinationElement.textContent = flightData.destination || "No definido";

    // Fechas (formateadas en UTC para no restar un día)
    if (dateIdaElement) {
      dateIdaElement.textContent = flightData.dateIda
        ? formatearFechaUTC(flightData.dateIda)
        : "No disponible";
    }
    if (dateVueltaElement) {
      dateVueltaElement.textContent = flightData.dateVuelta
        ? formatearFechaUTC(flightData.dateVuelta)
        : "";
    }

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

    if (passengersElement) passengersElement.textContent = ` ${totalPassengers}`;

    // Totales
    const totalIda = flightData.ticketPriceIda || 0;
    const totalVuelta = flightData.ticketPriceVuelta || 0;
    let total = (totalIda + totalVuelta) * payingPassengers;

    if (totalPriceElement) totalPriceElement.textContent = total.toLocaleString();

    // Solo ida
    if (!flightData.dateVuelta || flightData.dateVuelta.trim() === "") {
      if (dateVueltaElement) dateVueltaElement.textContent = "";
      if (totalPriceElement) totalPriceElement.textContent = (totalIda * payingPassengers).toLocaleString();
    }

    // Guarda info para P4, **normalizando fechas a ISO**
    const passengerInfo = {
      origin: flightData.origin,
      destination: flightData.destination,
      dateIda: toISODateSafe(flightData.dateIda),
      dateVuelta: toISODateSafe(flightData.dateVuelta),
      totalPassengers: totalPassengers,
      totalPrice: total,
    };
    localStorage.setItem("passengerInfo", JSON.stringify(passengerInfo));
  } else {
    alert("No se encontraron datos. Regresa a la página de inicio.");
    window.location.href = "../P2/flight-detail.html";
    return;
  }

  // ===== Navegación =====
  const submitButton = document.getElementById("submit-button");
  if (submitButton) {
    submitButton.addEventListener("click", (event) => {
      event.preventDefault();
      window.location.href = "../P4/servicios.html";
    });
  }

  // (opcional) recordatorio de última página
  sessionStorage.setItem("ultimaPagina", window.location.pathname);
});

// Si recargas, vuelve a la última sin bucles
window.addEventListener("load", () => {
  const ultimaPagina = sessionStorage.getItem("ultimaPagina");
  if (ultimaPagina && ultimaPagina !== window.location.pathname) {
    sessionStorage.removeItem("ultimaPagina");
    window.location.href = ultimaPagina;
  }
});
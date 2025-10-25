/**
 * CONFIGURACIÃ“N
 */
// const API_URL = 'https://d9o2bj036p7mb.cloudfront.net'; // Cambiar segÃºn convenga.
const API_URL = 'https://dfjzmsbppi61g.cloudfront.net'; // Cambiar segÃºn convenga.

const LS = window.localStorage;

const monthDic = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const dayDic = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom'];

const countries = [
    {
        regionName: "America del Norte",
        costRange: [750, 1100],
        countries: [
            "CanadÃ¡",
            "Estados Unidos",
            "MÃ©xico"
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
            "PanamÃ¡",
            "Aruba",
            "Barbados",
            "Cuba",
            "Curazao",
            "Puerto Rico",
            "RepÃºblica Dominicana"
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
            "PerÃº",
            "Uruguay",
            "Venezuela"
        ]
    },
    {
        regionName: "Europa y otros",
        costRange: [1300, 1900],
        countries: [
            "EspaÃ±a",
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
            city: "BogotÃ¡",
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


// P4 - servicios (UTC-safe, consolidado)

document.addEventListener("DOMContentLoaded", () => {
  // ===== Helpers de fecha (UTC, sin desfases) =====
  function parseISOToUTC(iso) {
    // iso: "YYYY-MM-DD"
    const [yyyy, mm, dd] = (iso || "").split("-").map(Number);
    return new Date(Date.UTC(yyyy, (mm || 1) - 1, dd || 1));
  }

  function toISODateSafe(fechaStr) {
    if (!fechaStr) return null;

    // DD/MM/YYYY
    if (fechaStr.includes("/")) {
      const [dd, mm, yyyy] = fechaStr.split("/");
      const d = new Date(Date.UTC(+yyyy, +mm - 1, +dd));
      return isNaN(d) ? null : d.toISOString().slice(0, 10);
    }

    // YYYY-MM-DD (ya estÃ¡ OK)
    if (/^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) return fechaStr;

    // Ãšltimo recurso: normaliza a UTC
    const d = new Date(fechaStr);
    if (isNaN(d)) return null;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
      .toISOString()
      .slice(0, 10);
  }

  function formatearFechaUTC(fechaStr) {
    const iso = toISODateSafe(fechaStr);
    if (!iso) return "No disponible";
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

  // ===== Datos =====
  const passengerInfo = JSON.parse(localStorage.getItem("passengerInfo")) || {};

  // ===== Referencias DOM =====
  const originEl       = document.getElementById("summary-origin");
  const destinationEl  = document.getElementById("summary-destination");
  const dateIdaEl      = document.getElementById("summary-date-ida");
  const dateVueltaEl   = document.getElementById("summary-date-vuelta");
  const passengersEl   = document.getElementById("summary-passengers");
  const totalPriceEls  = document.querySelectorAll(".total-price");

  // ===== Pintado =====
  if (passengerInfo.origin && passengerInfo.destination) {
    if (originEl)      originEl.textContent      = passengerInfo.origin || "No definido";
    if (destinationEl) destinationEl.textContent = passengerInfo.destination || "No definido";

    if (dateIdaEl) {
      dateIdaEl.textContent = passengerInfo.dateIda
        ? formatearFechaUTC(passengerInfo.dateIda)
        : "No disponible";
    }
    if (dateVueltaEl) {
      dateVueltaEl.textContent = passengerInfo.dateVuelta
        ? formatearFechaUTC(passengerInfo.dateVuelta)
        : "";
    }

    if (passengersEl) passengersEl.textContent = ` ${passengerInfo.totalPassengers || 0}`;

    // Si existe un total final de servicios, lo mostramos; si no, el total base
    const totalFinalServicios = localStorage.getItem("totalFinalServicios");
    const monto = Number(totalFinalServicios ?? passengerInfo.totalPrice ?? 0);

    totalPriceEls.forEach((el) => {
      el.textContent = monto.toLocaleString("es-CO", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      });
    });
  } else {
    alert("No se encontraron datos de vuelo.");
  }
});
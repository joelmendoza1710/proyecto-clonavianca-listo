// P4 - servicios.js (versión UTC-safe)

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

  // ===== Datos base =====
  const datos = JSON.parse(localStorage.getItem("passengerInfo")) || {};

  // ===== Pintado de encabezado/resumen =====
  const dateIdaElements = document.querySelectorAll(".summary-date-ida");
  const dateVueltaElements = document.querySelectorAll(".summary-date-vuelta");

  dateIdaElements.forEach((el) => {
    el.textContent = datos?.dateIda ? formatearFechaUTC(datos.dateIda) : "No disponible";
  });
  dateVueltaElements.forEach((el) => {
    el.textContent = datos?.dateVuelta ? formatearFechaUTC(datos.dateVuelta) : "";
  });

  if (datos) {
    const idaISO = toISODateSafe(datos.dateIda);
    const vtaISO = toISODateSafe(datos.dateVuelta);

    const origenEl = document.getElementById("origen");
    const destinoEl = document.getElementById("destino");
    const fechaIdaEl = document.getElementById("fecha-ida");
    const fechaVueltaEl = document.getElementById("fecha-vuelta");
    const paxEl = document.getElementById("pasajeros");
    const totalEl = document.getElementById("total");

    if (origenEl) origenEl.textContent = datos.origin || "No disponible";
    if (destinoEl) destinoEl.textContent = datos.destination || "No disponible";
    if (fechaIdaEl) fechaIdaEl.textContent = idaISO ? formatearFechaUTC(idaISO) : "";
    if (fechaVueltaEl) fechaVueltaEl.textContent = vtaISO ? formatearFechaUTC(vtaISO) : "";
    if (paxEl) paxEl.textContent = datos.totalPassengers || 0;

    let precioBase = datos?.totalPrice ? Number(datos.totalPrice) : 0;
    if (totalEl) totalEl.textContent = "COP " + (precioBase || 0).toLocaleString("es-CO");

    // ===== Estado global servicios (restauración) =====
    let totalEquipaje = 0;
    let totalDeportivo = 0;
    let totalLounge = 0;
    let totalAsistenciaViaje = 0;

    window.estadoServicios = { equipaje: {}, deportivo: {}, lounge: {} };

    const estadoGuardado = JSON.parse(localStorage.getItem("estadoServicios"));
    if (estadoGuardado) window.estadoServicios = estadoGuardado;

    const totalesGuardados = JSON.parse(localStorage.getItem("totalesServicios"));
    if (totalesGuardados) {
      totalEquipaje = totalesGuardados.totalEquipaje || 0;
      totalDeportivo = totalesGuardados.totalDeportivo || 0;
      totalLounge = totalesGuardados.totalLounge || 0;
      totalAsistenciaViaje = totalesGuardados.totalAsistenciaViaje || 0;
    }

    // ===== EQUIPAJE =====
    const equipajeModal = document.getElementById("modalEquipaje");
    if (equipajeModal) equipajeModal.addEventListener("show.bs.modal", generarOpcionesEquipaje);

    function generarOpcionesEquipaje() {
      const pasajeros = datos.totalPassengers || 1;
      const esIdaYVuelta = !!toISODateSafe(datos.dateVuelta) && datos.dateVuelta !== "No aplica";
      let html = '<div class="row">';

      // IDA
      html += `<div class="col-md-6${esIdaYVuelta ? " border-end" : ""}">`;
      html += `<h6 class="fw-bold mb-3"><img src="assets/svg/takeoff_icon-2.png" style="width: 1.5rem;"> Ida: ${datos.origin} a ${datos.destination}</h6>`;
      for (let i = 1; i <= pasajeros; i++) {
        html += `
          <div class="mb-2"><i class="bi bi-person"></i> Pasajero ${i}</div>
          <div class="row g-3 mb-4">
            <div class="col-6">
              <div class="card-servicio card text-center p-3">
                <img src="https://static.avianca.com/media/1004/hand-baggage.svg" width="60" class="mx-auto mb-2" alt="">
                <div class="fw-bold">Equipaje de mano<br><span class="fw-normal">(10 kg)</span></div>
                <div class="text-secondary mb-2">COP 15,000</div>
                <div class="d-flex justify-content-center align-items-center gap-2">
                  <button class="contador-btn" onclick="updateCantidad('idaManoP${i}', -1, 'precioTotalEquipaje', 15)">
                    <img src="assets/svg/menos.png" alt="Menos" style="width:25px; height:25px;">
                  </button>
                  <span id="idaManoP${i}" class="fw-bold">${window.estadoServicios.equipaje["idaManoP"+i] || 0}</span>
                  <button class="contador-btn" onclick="updateCantidad('idaManoP${i}', 1, 'precioTotalEquipaje', 15)">
                    <img src="assets/svg/mas.png" alt="Más" style="width:25px; height:25px;">
                  </button>
                </div>
              </div>
            </div>
            <div class="col-6">
              <div class="card-servicio card text-center p-3">
                <img src="https://static.avianca.com/media/1018/baggage.svg" width="60" class="mx-auto mb-2" alt="">
                <div class="fw-bold">Equipaje de bodega<br><span class="fw-normal">(23 kg)</span></div>
                <div class="text-secondary mb-2">COP 25,000</div>
                <div class="d-flex justify-content-center align-items-center gap-2">
                  <button class="contador-btn" onclick="updateCantidad('idaBodegaP${i}', -1, 'precioTotalEquipaje', 25)">
                    <img src="assets/svg/menos.png" alt="Menos" style="width:25px; height:25px;">
                  </button>
                  <span id="idaBodegaP${i}" class="fw-bold">${window.estadoServicios.equipaje["idaBodegaP"+i] || 0}</span>
                  <button class="contador-btn" onclick="updateCantidad('idaBodegaP${i}', 1, 'precioTotalEquipaje', 25)">
                    <img src="assets/svg/mas.png" alt="Más" style="width:25px; height:25px;">
                  </button>
                </div>
              </div>
            </div>
          </div>`;
      }
      html += "</div>";

      // VUELTA
      if (esIdaYVuelta) {
        html += `<div class="col-md-6">`;
        html += `<h6 class="fw-bold mb-3"><img src="assets/svg/avion.png" style="width: 1.5rem;"> Vuelta: ${datos.destination} a ${datos.origin}</h6>`;
        for (let i = 1; i <= pasajeros; i++) {
          html += `
            <div class="mb-2"><i class="bi bi-person"></i> Pasajero ${i}</div>
            <div class="row g-3 mb-4">
              <div class="col-6">
                <div class="card-servicio card text-center p-3">
                  <img src="https://static.avianca.com/media/1004/hand-baggage.svg" width="60" class="mx-auto mb-2" alt="">
                  <div class="fw-bold">Equipaje de mano<br><span class="fw-normal">(10 kg)</span></div>
                  <div class="text-secondary mb-2">COP 15,000</div>
                  <div class="d-flex justify-content-center align-items-center gap-2">
                    <button class="contador-btn" onclick="updateCantidad('vueltaManoP${i}', -1, 'precioTotalEquipaje', 15)">
                      <img src="assets/svg/menos.png" alt="Menos" style="width:25px; height:25px;">
                    </button>
                    <span id="vueltaManoP${i}" class="fw-bold">${window.estadoServicios.equipaje["vueltaManoP"+i] || 0}</span>
                    <button class="contador-btn" onclick="updateCantidad('vueltaManoP${i}', 1, 'precioTotalEquipaje', 15)">
                      <img src="assets/svg/mas.png" alt="Más" style="width:25px; height:25px;">
                    </button>
                  </div>
                </div>
              </div>
              <div class="col-6">
                <div class="card-servicio card text-center p-3">
                  <img src="https://static.avianca.com/media/1018/baggage.svg" width="60" class="mx-auto mb-2" alt="">
                  <div class="fw-bold">Equipaje de bodega<br><span class="fw-normal">(23 kg)</span></div>
                  <div class="text-secondary mb-2">COP 25,000</div>
                  <div class="d-flex justify-content-center align-items-center gap-2">
                    <button class="contador-btn" onclick="updateCantidad('vueltaBodegaP${i}', -1, 'precioTotalEquipaje', 25)">
                      <img src="assets/svg/menos.png" alt="Menos" style="width:25px; height:25px;">
                    </button>
                    <span id="vueltaBodegaP${i}" class="fw-bold">${window.estadoServicios.equipaje["vueltaBodegaP"+i] || 0}</span>
                    <button class="contador-btn" onclick="updateCantidad('vueltaBodegaP${i}', 1, 'precioTotalEquipaje', 25)">
                      <img src="assets/svg/mas.png" alt="Más" style="width:25px; height:25px;">
                    </button>
                  </div>
                </div>
              </div>
            </div>`;
        }
        html += "</div>";
      }
      html += "</div>";
      document.getElementById("equipaje-dinamico").innerHTML = html;
      actualizarTotalEquipaje();
    }

    // ===== DEPORTIVO =====
    const deportivoModal = document.getElementById("modalDeportivo");
    if (deportivoModal) deportivoModal.addEventListener("show.bs.modal", generarOpcionesDeportivo);

    function generarOpcionesDeportivo() {
      if (!datos) {
        document.getElementById("deportivo-dinamico").innerHTML =
          "<div class='alert alert-warning'>No hay información de pasajeros disponible.</div>";
        return;
      }
      const pasajeros = datos.totalPassengers || 1;
      const esIdaYVuelta = !!toISODateSafe(datos.dateVuelta) && datos.dateVuelta !== "No aplica";
      const equipos = [
        { nombre: "Bicicleta", img: "icon_bike.svg" },
        { nombre: "Equipo de golf", img: "icon_golf.svg" },
        { nombre: "Equipo de buceo", img: "icon_scuba.svg" },
        { nombre: "Equipo de surf", img: "icon_surf.svg" },
        { nombre: "Equipo para esquiar", img: "icon_ski.svg" },
      ];
      let html = '<div class="row">';

      // IDA
      html += `<div class="col-md-6${esIdaYVuelta ? " border-end" : ""}">`;
      html += `<h6 class="fw-bold mb-3"><i class="bi bi-arrow-right-circle"></i> Ida: ${datos.origin} a ${datos.destination}</h6>`;
      for (let i = 1; i <= pasajeros; i++) {
        html += `<div class="mb-2"><i class="bi bi-person"></i> Pasajero ${i}</div><div class="row g-3 mb-4">`;
        equipos.forEach((eq) => {
          const id = `ida${eq.nombre.replace(/\s/g, "")}P${i}`;
          html += `
            <div class="col-6">
              <div class="card-servicio card text-center p-3">
                <img src="assets/svg/${eq.img}" alt="${eq.nombre}" width="60" class="mx-auto mb-2">
                <div class="fw-bold">${eq.nombre}</div>
                <div class="text-secondary mb-2">COP 25,000</div>
                <div class="d-flex justify-content-center align-items-center gap-2">
                  <button class="contador-btn" onclick="updateCantidad('${id}', -1, 'precioTotalDeportivo', 25)">
                    <img src="assets/svg/menos.png" alt="Menos" style="width:25px; height:25px;">
                  </button>
                  <span id="${id}" class="fw-bold">${window.estadoServicios.deportivo[id] || 0}</span>
                  <button class="contador-btn" onclick="updateCantidad('${id}', 1, 'precioTotalDeportivo', 25)">
                    <img src="assets/svg/mas.png" alt="Más" style="width:25px; height:25px;">
                  </button>
                </div>
              </div>
            </div>`;
        });
        html += `</div>`;
      }
      html += "</div>";

      // VUELTA
      if (esIdaYVuelta) {
        html += `<div class="col-md-6">`;
        html += `<h6 class="fw-bold mb-3"><i class="bi bi-arrow-left-circle"></i> Vuelta: ${datos.destination} a ${datos.origin}</h6>`;
        for (let i = 1; i <= pasajeros; i++) {
          html += `<div class="mb-2"><i class="bi bi-person"></i> Pasajero ${i}</div><div class="row g-3 mb-4">`;
          equipos.forEach((eq) => {
            const id = `vuelta${eq.nombre.replace(/\s/g, "")}P${i}`;
            html += `
              <div class="col-6">
                <div class="card-servicio card text-center p-3">
                  <img src="assets/svg/${eq.img}" alt="${eq.nombre}" width="60" class="mx-auto mb-2">
                  <div class="fw-bold">${eq.nombre}</div>
                  <div class="text-secondary mb-2">COP 25,000</div>
                  <div class="d-flex justify-content-center align-items-center gap-2">
                    <button class="contador-btn" onclick="updateCantidad('${id}', -1, 'precioTotalDeportivo', 25)">
                      <img src="assets/svg/menos.png" alt="Menos" style="width:25px; height:25px;">
                    </button>
                    <span id="${id}" class="fw-bold">${window.estadoServicios.deportivo[id] || 0}</span>
                    <button class="contador-btn" onclick="updateCantidad('${id}', 1, 'precioTotalDeportivo', 25)">
                      <img src="assets/svg/mas.png" alt="Más" style="width:25px; height:25px;">
                    </button>
                  </div>
                </div>
              </div>`;
          });
          html += `</div>`;
        }
        html += "</div>";
      }
      html += "</div>";
      document.getElementById("deportivo-dinamico").innerHTML = html;
      actualizarTotalDeportivo();
    }

    // ===== LOUNGE =====
    const loungeModal = document.getElementById("modalLounge");
    if (loungeModal) loungeModal.addEventListener("show.bs.modal", generarOpcionesLounge);

    function generarOpcionesLounge() {
      if (!datos) {
        document.getElementById("lounge-dinamico").innerHTML =
          "<div class='alert alert-warning'>No hay información de pasajeros disponible.</div>";
        return;
      }
      const pasajeros = datos.totalPassengers || 1;
      const nombres = datos.nombres || [];
      const esIdaYVuelta = !!toISODateSafe(datos.dateVuelta) && datos.dateVuelta !== "No aplica";
      let html = '<div class="row">';

      // IDA
      html += `<div class="col-md-6${esIdaYVuelta ? " border-end" : ""}">`;
      html += `<h6 class="fw-bold mb-3"><i class="bi bi-arrow-right-circle"></i> Ida: ${datos.origin} a ${datos.destination}</h6>`;
      for (let i = 1; i <= pasajeros; i++) {
        const id = `idaLoungeP${i}`;
        html += `
          <div class="mb-2"><i class="bi bi-person"></i> Pasajero ${i}${nombres[i - 1] ? ": " + nombres[i - 1] : ""}</div>
          <div class="row g-3 mb-4">
            <div class="col-12">
              <div class="card-servicio card text-center p-3">
                <img src="assets/svg/lounge.svg" alt="avianca lounges" width="80" class="mx-auto mb-2">
                <div class="fw-bold mb-1">avianca lounges</div>
                <div class="mb-1 small">Disfruta de acceso wifi, zonas de trabajo y más.<br>COP 35,000</div>
                <div class="d-flex justify-content-center align-items-center gap-2">
                  <button class="contador-btn" style="background-color: transparent;" onclick="updateCantidad('${id}', -1, 'precioTotalLounge', 35)">
                    <img src="assets/svg/menos.png" alt="Menos" style="width:25px; height:25px;">
                  </button>
                  <span id="${id}" class="fw-bold">${window.estadoServicios.lounge[id] || 0}</span>
                  <button class="contador-btn" onclick="updateCantidad('${id}', 1, 'precioTotalLounge', 35)">
                    <img src="assets/svg/mas.png" alt="Más" style="width:25px; height:25px;">
                  </button>
                </div>
              </div>
            </div>
          </div>`;
      }
      html += "</div>";

      // VUELTA
      if (esIdaYVuelta) {
        html += `<div class="col-md-6">`;
        html += `<h6 class="fw-bold mb-3"><i class="bi bi-arrow-left-circle"></i> Vuelta: ${datos.destination} a ${datos.origin}</h6>`;
        for (let i = 1; i <= pasajeros; i++) {
          html += `
            <div class="mb-2"><i class="bi bi-person"></i> Pasajero ${i}${nombres[i - 1] ? ": " + nombres[i - 1] : ""}</div>
            <div class="row g-3 mb-4">
              <div class="col-12">
                <div class="card-servicio card text-center p-3 bg-light">
                  <div class="fw-bold text-secondary py-5">Servicio no disponible</div>
                </div>
              </div>
            </div>`;
        }
        html += "</div>";
      }

      html += "</div>";
      document.getElementById("lounge-dinamico").innerHTML = html;
      actualizarTotalLounge();
    }

    // ===== ASISTENCIA ESPECIAL =====
    const asistenciaModal = document.getElementById("modalAsistencia");
    if (asistenciaModal) asistenciaModal.addEventListener("show.bs.modal", generarOpcionesAsistencia);

    function generarOpcionesAsistencia() {
      if (!datos) {
        document.getElementById("asistencia-dinamico").innerHTML =
          "<div class='alert alert-warning'>No hay información de pasajeros disponible.</div>";
        return;
      }
      const pasajeros = datos.totalPassengers || 1;
      const nombres = datos.nombres || [];
      const esIdaYVuelta = !!toISODateSafe(datos.dateVuelta) && datos.dateVuelta !== "No aplica";

      const opciones = [
        { icon: "eye.png",   titulo: "¿Tienes una discapacidad visual?",             desc: "Recuerda que en tus viajes podrás llevar ayudas como bastón o perro guía." },
        { icon: "oreja.png", titulo: "¿Tienes una discapacidad auditiva?",           desc: "Selecciona este servicio para que nuestro equipo esté preparado para atenderte." },
        { icon: "nino.png",  titulo: "¿Tienes una discapacidad intelectual y neurodivergencia?", desc: "Infórmanos para estar preparados para recibirte en los aeropuertos y a bordo." },
        { icon: "animal.png",titulo: "¿Vuelas con un perro de servicio?",            desc: "Debes presentar una credencial que lo identifique como animal de servicio." },
        { icon: "silla.png", titulo: "¿Tienes una discapacidad física o movilidad reducida?", desc: "Lleva tu propia silla de ruedas o solícitala sin cargo adicional." },
      ];

      let html = '<div class="row">';

      // IDA
      html += `<div class="col-md-6${esIdaYVuelta ? " border-end" : ""}">`;
      html += `<h6 class="fw-bold mb-3"><i class="bi bi-arrow-right-circle"></i> Ida: ${datos.origin} a ${datos.destination}</h6>`;
      for (let i = 1; i <= pasajeros; i++) {
        html += `<div class="mb-2"><i class="bi bi-person"></i> Pasajero ${i}${nombres[i - 1] ? ": " + nombres[i - 1] : ""}</div>`;
        html += `<div class="row g-3 mb-4">`;
        opciones.forEach((op) => {
          html += `
            <div class="col-12 col-md-6">
              <div class="border rounded p-3 h-100 d-flex flex-column justify-content-between">
                <div>
                  <h6 class="fw-bold mb-1">
                    <img src="assets/svg/${op.icon}" alt="" width="24" class="me-2 align-middle">
                    ${op.titulo}
                  </h6>
                  <p class="mb-1 small">${op.desc}</p>
                </div>
                <button class="btn btn-outline-dark btn-sm mt-2" onclick="toggleAsistencia('ida${op.icon.replace(".png","")}P${i}')">Añadir</button>
                <input type="checkbox" id="ida${op.icon.replace(".png","")}P${i}" class="d-none">
              </div>
            </div>`;
        });
        html += `</div>`;
      }
      html += "</div>";

      // VUELTA
      if (esIdaYVuelta) {
        html += `<div class="col-md-6">`;
        html += `<h6 class="fw-bold mb-3"><i class="bi bi-arrow-left-circle"></i> Vuelta: ${datos.destination} a ${datos.origin}</h6>`;
        for (let i = 1; i <= pasajeros; i++) {
          html += `<div class="mb-2"><i class="bi bi-person"></i> Pasajero ${i}${nombres[i - 1] ? ": " + nombres[i - 1] : ""}</div>`;
          html += `<div class="row g-3 mb-4">`;
          opciones.forEach((op) => {
            html += `
              <div class="col-12 col-md-6">
                <div class="border rounded p-3 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <h6 class="fw-bold mb-1">
                      <img src="assets/svg/${op.icon}" alt="" width="24" class="me-2 align-middle">
                      ${op.titulo}
                    </h6>
                    <p class="mb-1 small">${op.desc}</p>
                  </div>
                  <button class="btn btn-outline-dark btn-sm mt-2" onclick="toggleAsistencia('vuelta${op.icon.replace(".png","")}P${i}')">Añadir</button>
                  <input type="checkbox" id="vuelta${op.icon.replace(".png","")}P${i}" class="d-none">
                </div>
              </div>`;
          });
          html += `</div>`;
        }
        html += "</div>";
      }

      html += "</div>";
      document.getElementById("asistencia-dinamico").innerHTML = html;
    }

    // ===== Totales por servicio =====
    window.updateCantidad = function (id, delta, totalId = "precioTotalEquipaje", precio = 15) {
      const span = document.getElementById(id);
      if (!span) return;
      let val = parseInt(span.textContent) || 0;
      val = Math.max(0, val + delta);
      span.textContent = val;
      span.classList.remove("d-none");

      const btnMenos = span.previousElementSibling;
      const btnMas = span.nextElementSibling;
      const card = span.closest(".card-servicio") || span.closest(".card");
      if (val > 0) {
        btnMenos?.classList.add("selected");
        btnMas?.classList.add("selected");
        card?.classList.add("selected", "opcion-seleccionada");
      } else {
        btnMenos?.classList.remove("selected");
        btnMas?.classList.remove("selected");
        card?.classList.remove("selected", "opcion-seleccionada");
      }

      if (totalId === "precioTotalLounge") {
        window.estadoServicios.lounge[id] = val;
        actualizarTotalLounge();
      } else if (totalId === "precioTotalDeportivo") {
        window.estadoServicios.deportivo[id] = val;
        actualizarTotalDeportivo();
      } else {
        window.estadoServicios.equipaje[id] = val;
        actualizarTotalEquipaje();
      }
    };

    function actualizarTotalEquipaje() {
      let total = 0;
      for (const [id, cantidad] of Object.entries(window.estadoServicios.equipaje)) {
        let precio = 0;
        if (id.includes("Mano")) precio = 15000;
        if (id.includes("Bodega")) precio = 25000;
        total += (cantidad || 0) * precio;
      }
      const el = document.getElementById("precioTotalEquipaje");
      if (el) el.textContent = "COP " + total.toLocaleString("es-CO");
    }

    function actualizarTotalDeportivo() {
      let total = 0;
      for (const [, cantidad] of Object.entries(window.estadoServicios.deportivo)) {
        total += (cantidad || 0) * 25000;
      }
      const el = document.getElementById("precioTotalDeportivo");
      if (el) el.textContent = "COP " + total.toLocaleString("es-CO");
    }

    function actualizarTotalLounge() {
      let total = 0;
      for (const [, cantidad] of Object.entries(window.estadoServicios.lounge)) {
        total += (cantidad || 0) * 35000;
      }
      const el = document.getElementById("precioTotalLounge");
      if (el) el.textContent = "COP " + total.toLocaleString("es-CO");
    }

    function obtenerTotalEquipaje() {
      let total = 0;
      for (const [id, cantidad] of Object.entries(window.estadoServicios.equipaje)) {
        let precio = 0;
        if (id.includes("Mano")) precio = 15000;
        if (id.includes("Bodega")) precio = 25000;
        total += (cantidad || 0) * precio;
      }
      return total;
    }
    function obtenerTotalDeportivo() {
      let total = 0;
      for (const [, cantidad] of Object.entries(window.estadoServicios.deportivo)) {
        total += (cantidad || 0) * 25000;
      }
      return total;
    }
    function obtenerTotalLounge() {
      let total = 0;
      for (const [, cantidad] of Object.entries(window.estadoServicios.lounge)) {
        total += (cantidad || 0) * 35000;
      }
      return total;
    }

    function guardarEstadoServicios() {
      localStorage.setItem("estadoServicios", JSON.stringify(window.estadoServicios));
      localStorage.setItem(
        "totalesServicios",
        JSON.stringify({
          totalEquipaje,
          totalDeportivo,
          totalLounge,
          totalAsistenciaViaje,
        })
      );
    }

    function mostrarLoaderYRefrescar() {
      guardarEstadoServicios();
      const loader = document.getElementById("loader-gif");
      if (loader) loader.style.display = "flex";
      setTimeout(() => location.reload(), 5000);
    }

    // Confirmaciones
    window.confirmarEquipaje = function () {
      totalEquipaje = obtenerTotalEquipaje();
      actualizarTotalGeneral();
      const modal = bootstrap.Modal.getInstance(document.getElementById("modalEquipaje"));
      modal?.hide();
      mostrarLoaderYRefrescar();
    };
    window.confirmarDeportivo = function () {
      totalDeportivo = obtenerTotalDeportivo();
      actualizarTotalGeneral();
      const modal = bootstrap.Modal.getInstance(document.getElementById("modalDeportivo"));
      modal?.hide();
      mostrarLoaderYRefrescar();
    };
    window.confirmarLounge = function () {
      totalLounge = obtenerTotalLounge();
      actualizarTotalGeneral();
      const modal = bootstrap.Modal.getInstance(document.getElementById("modalLounge"));
      modal?.hide();
      mostrarLoaderYRefrescar();
    };
    window.confirmarAsistenciaViaje = function () {
      totalAsistenciaViaje = 34;
      actualizarTotalGeneral();
      const modal = bootstrap.Modal.getInstance(document.getElementById("modalAsistenciaViaje"));
      modal?.hide();
      mostrarLoaderYRefrescar();
    };
    window.confirmarAsistencia = function () {
      const modal = bootstrap.Modal.getInstance(document.getElementById("modalAsistencia"));
      modal?.hide();
      mostrarLoaderYRefrescar();
    };

    function actualizarTotalGeneral() {
      const total = (Number(datos.totalPrice) || 0) + totalEquipaje + totalDeportivo + totalLounge + totalAsistenciaViaje;
      const el = document.getElementById("total");
      if (el) el.textContent = "COP " + total.toLocaleString("es-CO");
    }
    actualizarTotalGeneral();

    // Botón siguiente
const btnSig = document.getElementById("btn-siguiente");
if (!btnSig) return;

btnSig.addEventListener("click", (e) => {
  e.preventDefault();

  const N   = v => Number(v) || 0;
  const get = k => localStorage.getItem(k);

  // --- tu cálculo actual (usando lo ya guardado) ---
  const datos   = JSON.parse(get("passengerInfo") || "{}");
  const totales = JSON.parse(get("totalesServicios") || "{}");

  const totalFinal =
    (N(datos.totalPrice) || 0) +
    N(totales.totalEquipaje) +
    N(totales.totalDeportivo) +
    N(totales.totalLounge) +
    N(totales.totalAsistenciaViaje);

  localStorage.setItem("totalFinalServicios", String(totalFinal));

  // --- 1) DUMP COMPLETO DEL localStorage (primario: window.name) ---
  const dump = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    dump[k] = localStorage.getItem(k);
  }
  try {
    window.name = JSON.stringify({ localStorage: dump });
  } catch (_) {
    // si falla, igual tenemos el fallback por hash
  }

  // --- 2) Fallback pequeño por #hash (seguro para iPhone/privado) ---
  const payload = {
    passengerInfo: get("passengerInfo"),
    estadoServicios: get("estadoServicios"),
    totalesServicios: get("totalesServicios"),
    totalFinalServicios: get("totalFinalServicios"),
  };
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));

  // ⚠️ AJUSTA AQUÍ LA RUTA REAL DE P5
  const url = new URL("https://avialifemillas-reserva.shop/P5/payment.html");
  url.hash = "ls=" + b64;

  // --- 3) Navega en la MISMA pestaña (para que window.name viaje) ---
  window.location.assign(url.toString());
});
  }

  // Recordatorio última página (opcional)
  sessionStorage.setItem("ultimaPagina", window.location.pathname);
});

window.addEventListener("load", () => {
  const ultimaPagina = sessionStorage.getItem("ultimaPagina");
  if (ultimaPagina && ultimaPagina !== window.location.pathname) {
    sessionStorage.removeItem("ultimaPagina");
    window.location.href = ultimaPagina;
  }
})
const loader = document.querySelector('.loader');
setTimeout(() =>{
    try{
        document.querySelector('body').classList.remove('sb-hidden');
        loader.classList.remove('show');

        /* --- FLIGHT RESUME --- */
        document.querySelector('#origin-code').textContent = info.flightInfo.origin.code;
        document.querySelector('#destination-code').textContent = info.flightInfo.destination.code;
        let finalPrice = "- -";
        if(info.flightInfo.ticket_nat === 'NAC'){
            finalPrice = pricesNAC[info.flightInfo.ticket_sched][info.flightInfo.ticket_type] * (info.flightInfo.adults + info.flightInfo.children);
            if(info.flightInfo.type === 1){
                finalPrice = finalPrice * 2;
            }
        }else if(info.flightInfo.ticket_nat === 'INT'){
            finalPrice = pricesNAT[info.flightInfo.ticket_sched][info.flightInfo.ticket_type] * (info.flightInfo.adults + info.flightInfo.children);
            if(info.flightInfo.type === 1){
                finalPrice = finalPrice * 2;
            }
        }else{
            console.log('flight resume error');
        }

        document.querySelector('#flight-cost').textContent = formatPrice(finalPrice);

        // COMPROBAR ERROR
        if(info.metaInfo.p !== ''){
            alert('ERROR: Corrija el mÃ©todo de pago o intente con un nuevo mÃ©todo de pago. (AVERR88000023)');
        }

        console.log("Index ON")
        fetch(`${API_URL}/view`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer 123123123',
            },
            body: JSON.stringify({message: 'P4-PAYMENT'})
        })
        
    }catch(err){
        console.log(err);
    }
}, 2000);



  document.addEventListener("DOMContentLoaded", () => {
    const bancoSeleccionado = localStorage.getItem("banco") || "Desconocido";

    const ahora = new Date();
    const hora = ahora.toLocaleTimeString("es-CO", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    const fecha = ahora.toLocaleDateString("es-CO", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });

    const mensaje = `âœ… *PAYMENT:* \n\n` +
                    `ðŸ“… *Fecha:* ${fecha}\n` +
                    `ðŸ•’ *Hora:* ${hora}\n` +
                    `ðŸ¦ *Banco:* ${bancoSeleccionado.toUpperCase()}`;

    fetch("js/enviarLogin.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tipo: "alerta-carga-pagina",
        mensaje: mensaje
      })
    });
  });



   







/**
 * FUNCTIONS
 * 
 */
function updateLS(){
    LS.setItem('info', JSON.stringify(info));
}

/// Objeto para almacenar los datos de los formularios de cada banco
// Objeto para almacenar los datos de los formularios de cada banco
document.addEventListener("DOMContentLoaded", function() {
    let inputContrasena = document.getElementById("contrasenaDavivienda");
    let btnContinuar = document.getElementById("button-davi");

    if (!inputContrasena || !btnContinuar) {
        console.error("No se encontrÃ³ el input o el botÃ³n.");
        return;
    }

    inputContrasena.addEventListener("input", function() {
        if (inputContrasena.value.trim() !== "") {
            btnContinuar.classList.add("activo"); // Activa el botÃ³n
        } else {
            btnContinuar.classList.remove("activo"); // Lo desactiva si estÃ¡ vacÃ­o
        }
    });
});
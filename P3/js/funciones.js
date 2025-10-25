document.addEventListener("DOMContentLoaded", () => {   
    // Recuperamos los datos de vuelo guardados en el localStorage
   
  
   
    const flightData = JSON.parse(localStorage.getItem("flightData")) || {};

    // Referencia al contenedor donde se agregarán los formularios
    const formContainer = document.getElementById("passenger-forms");

    // Verificamos que existan los datos de vuelo
    if (flightData.origin && flightData.destination) {
        // Obtener el número de pasajeros por categoría
        const numAdults = flightData.passengers?.adults || 0;
        const numTeens = flightData.passengers?.teens || 0;
        const numChildren = flightData.passengers?.children || 0;
        const numBabies = flightData.passengers?.babies || 0;

        // Función para generar el formulario de pasajeros
        function crearFormulario(tipo, index) {
            return `
                <div class="passenger-form">
                    <h3>${tipo} ${index + 1}</h3>
                    <form>
                    
                        <div class="form-group-adulto">
                <div class="div-nombre-genero">       
                            <select name="gender" required class="custom-select">
                                <option value="" disabled selected>Género*</option>
                                <option value="masculino">Masculino</option>
                                <option value="femenino">Femenino</option>
                                <option value="otro">Otro</option>
                            </select>
                        </div>
                        
                        <div class="form-group-nombre">
                            
                            <input type="text" name="first-name" class="custom-nombre" placeholder="Nombre*" required>
                        </div>
                        </div>
                        <div class="form-group">
                            
                            <input type="text" name="last-name" class="custom-apellido" placeholder="Apellido*" required>
                        </div>
                        <div class="form-group-fecha">
                       <label>Fecha de Nacimiento*</label>
                     <div class="div-fecha">
                          
                            <select name="birth-day" class="birth-day" required>${generarOpciones(1, 31, "Día")}</select>
                            <select name="birth-month" required>${generarMeses()}</select>
                            <select name="birth-year" required>${generarOpciones(1950, 2024, "Año")}</select>
                        </div>
                        <div class="form-group">
                        </div>
                         
                            <select name="nationality" class="nacionalidad" required>
                                <option value="" disabled selected>Nacionalidad de tu documento viajero </option>
                                <option value="colombian">Colombia</option>
                                            <option value="argentina">Argentina</option>
                                <option value="brasil">Brasil</option>
                
                                <option value="argentina">Bolivia</option>
                                <option value="Mexico">Mexico</option>
                                <option value="chile">Chile</option>
                                <option value="españa">España</option>
                                <option value="francia">Francia</option>
                                <option value="italia">Italia</option>
                                            <option value="Peru">Peru</option>
                                <option value="paraguay">Paraguay</option>            <option value="Uruguay">Uruguay</option>
                                <option value="ecuador">Ecuador</option>
                
                
                                <option value="venezuela">Venezuela</option>
                            </select>
                        </div>
                    </form>
                </div>
            `;
        }

        // Funciones auxiliares para generar opciones de select
        function generarOpciones(inicio, fin, textoDefault) {
            let opciones = `<option value="" disabled selected>${textoDefault}</option>`;
            for (let i = inicio; i <= fin; i++) {
                opciones += `<option value="${i}">${i}</option>`;
            }
            return opciones;
        }

        function generarMeses() {
            const meses = [
                "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
                "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
            ];
            let opciones = `<option value="" disabled selected>Mes</option>`;
            meses.forEach((mes, i) => {
                opciones += `<option value="${i + 1}">${mes}</option>`;
            });
            return opciones;
        }

        // Generar y agregar los formularios al contenedor
        formContainer.innerHTML = ""; // Limpiar antes de agregar nuevos
        for (let i = 0; i < numAdults; i++) {
            formContainer.innerHTML += crearFormulario("Adulto", i);
        }
        for (let i = 0; i < numTeens; i++) {
            formContainer.innerHTML += crearFormulario("Adolescente", i);
        }
        for (let i = 0; i < numChildren; i++) {
            formContainer.innerHTML += crearFormulario("Niño", i);
        }
        for (let i = 0; i < numBabies; i++) {
            formContainer.innerHTML += crearFormulario("Bebé", i);
        }
     

    } else { 
        alert("No se encontraron datos. Regresa a la página de inicio.");  
        window.location.href = "../P2/flight-detail.html";
    }   
});

 
// Antes de salir de la página, guardamos la URL actual
 const ultimaPagina = sessionStorage.getItem("ultimaPagina");
        if (!ultimaPagina || ultimaPagina !== window.location.href) {
            sessionStorage.setItem("ultimaPagina", window.location.href);
        }
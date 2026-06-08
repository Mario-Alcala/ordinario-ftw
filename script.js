// Variables de control de estado globales
let datosXMLGlobal = null;
let sesionActiva = false;
let favoritosArray = []; 
let sugerenciasArray = []; 

/**
 * Valida las credenciales del formulario de Acceso
 */
function validarUsuario(event) {
    event.preventDefault();
    
    const usuarioInput = document.getElementById("usuario").value.trim();
    const passwordInput = document.getElementById("password").value;
    const msgContenedor = document.getElementById("login-status-msg");

    if (usuarioInput.toLowerCase() === "mario" && passwordInput === "1234") {
        sesionActiva = true;
        
        // Modificaciones internas exclusivas de la sección Acceso
        document.getElementById("form-login").style.display = "none";
        document.getElementById("info-sesion-activa").style.display = "block";
        document.getElementById("nombre-usuario-sesion").textContent = usuarioInput;
        
        if (msgContenedor) msgContenedor.style.display = "none";
        
        // Sincronizar visibilidad de subcontenedores bloqueados en todo el sistema
        actualizarVisibilidadPorSesion();
    } else {
        sesionActiva = false;
        if (msgContenedor) {
            msgContenedor.style.display = "block";
            msgContenedor.className = "text-alerta fw-bold mb-3";
            msgContenedor.innerHTML = `<i class="bi bi-exclamation-triangle-fill me-1"></i> Credenciales inválidas. Intente de nuevo.`;
        }
    }
}

/**
 * Destruye el estado de autenticación de la sesión activa
 */
function cerrarSesion() {
    sesionActiva = false;
    document.getElementById("form-login").reset();
    document.getElementById("form-login").style.display = "block";
    document.getElementById("info-sesion-activa").style.display = "none";
    
    // Resetear contenedores internos por protección de datos
    const detalleVacio = document.getElementById("contenedor-detalle-vacio");
    const detalleActivo = document.getElementById("contenedor-detalle-activo");
    if (detalleVacio) detalleVacio.style.display = "block";
    if (detalleActivo) detalleActivo.style.display = "none";
    
    const favContenedor = document.getElementById("tabla-favoritos-contenedor");
    if (favContenedor) {
        favContenedor.innerHTML = `<p class="text-muted text-center py-3"><i class="bi bi-star me-1"></i> No has añadido elementos a tu lista de favoritos todavía.</p>`;
    }
    favoritosArray = [];

    // Reestablecer muros protectores
    actualizarVisibilidadPorSesion();
}

/**
 * Controla de manera limpia los candados de protección sin interferir con el ruteador SPA
 */
function actualizarVisibilidadPorSesion() {
    const modulosProtegidos = ['catalogo', 'detalles', 'favoritos', 'artistas'];
    
    modulosProtegidos.forEach(id => {
        const areaRestringida = document.getElementById(`area-restringida-${id}`);
        const bloqueMuro = document.getElementById(`bloqueo-${id}`);
        
        if (sesionActiva) {
            if (areaRestringida) areaRestringida.style.display = "block";
            if (bloqueMuro) bloqueMuro.style.display = "none";
        } else {
            if (areaRestringida) areaRestringida.style.display = "none";
            if (bloqueMuro) bloqueMuro.style.display = "block";
        }
    });
}

/**
 * Enrutador de navegación Single Page Application (SPA)
 */
function navegar(pestanaId) {
    const paginas = ['inicio', 'catalogo', 'detalles', 'favoritos', 'acceso', 'artistas', 'sugerencias'];
    
    // Ocultar estrictamente CADA sección principal para que no se encimen en el viewport
    paginas.forEach(id => {
        const elementoSeccion = document.getElementById(`sec-${id}`);
        const botonMenu = document.getElementById(`btn-${id}`);
        
        if (elementoSeccion) elementoSeccion.style.display = 'none';
        if (botonMenu) botonMenu.classList.remove('active');
    });

    // Desplegar únicamente la sección seleccionada por el usuario
    const seccionObjetivo = document.getElementById(`sec-${pestanaId}`);
    const botonObjetivo = document.getElementById(`btn-${pestanaId}`);
    
    if (seccionObjetivo) seccionObjetivo.style.display = 'block';
    if (botonObjetivo) botonObjetivo.classList.add('active');
}

/**
 * Petición asíncrona (AJAX) para cargar el repositorio XML
 */
function cargarXML() {
    if (!sesionActiva) return;

    const xhttp = new XMLHttpRequest();
    xhttp.onload = function() {
        if (this.status == 200) {
            datosXMLGlobal = this.responseXML;
            if (datosXMLGlobal) {
                procesarTabla(datosXMLGlobal);
                procesarArtistasYDiscografias(datosXMLGlobal);
                renderizarFavoritos();
            }
        }
    };
    xhttp.open("GET", "biblioteca.xml", true);
    xhttp.send();
}

/**
 * Transforma el XML en tabla inyectando gatillos de acción
 */
function procesarTabla(xml) {
    const discos = xml.getElementsByTagName("DISCO");
    let tablaHTML = `
        <table>
            <thead>
                <tr>
                    <th>Fav</th>
                    <th>Formato</th>
                    <th>Título</th>
                    <th>Artista / Grupo</th>
                    <th>Año</th>
                    <th>Precio</th>
                </tr>
            </thead>
            <tbody id="cuerpoTabla">
    `;

    for (let i = 0; i < discos.length; i++) {
        let id = discos[i].getAttribute("id");
        let tipo = discos[i].getElementsByTagName("TIPO")[0]?.textContent || "N/A";
        let titulo = discos[i].getElementsByTagName("TITULO")[0]?.textContent || "N/A";
        let artista = discos[i].getElementsByTagName("ARTISTA")[0]?.textContent || "N/A";
        let año = discos[i].getElementsByTagName("AÑO")[0]?.textContent || "N/A";
        let precio = parseFloat(discos[i].getElementsByTagName("PRECIO")[0]?.textContent || 0).toFixed(2);

        const esFav = favoritosArray.includes(id);
        const iconoFav = esFav ? "bi-star-fill" : "bi-star";
        const claseFav = esFav ? "marcado" : "";

        tablaHTML += `
            <tr>
                <td>
                    <button onclick="alternarFavorito('${id}')" class="btn-fav-marcar ${claseFav}">
                        <i class="bi ${iconoFav}"></i>
                    </button>
                </td>
                <td><strong>${tipo.toUpperCase()}</strong></td>
                <td><a onclick="verDetalleDisco('${id}')" class="enlace-detalle">${titulo}</a></td>
                <td>${artista}</td>
                <td>${año}</td>
                <td>$${precio} MXN</td>
            </tr>
        `;
    }

    tablaHTML += `</tbody></table>`;
    document.getElementById("tabla-catalogo-contenedor").innerHTML = discos.length > 0 ? tablaHTML : `<p class="text-muted">No hay registros.</p>`;
}

/**
 * Filtro de búsqueda en tiempo real
 */
function filtrarCatalogo() {
    let filtro = document.getElementById("inputFiltro").value.toLowerCase();
    let tbody = document.getElementById("cuerpoTabla");
    if (!tbody) return;
    
    let filas = tbody.getElementsByTagName("tr");
    for (let i = 0; i < filas.length; i++) {
        let textoFila = filas[i].innerText.toLowerCase();
        filas[i].style.display = textoFila.includes(filtro) ? "" : "none";
    }
}

/**
 * Redirecciona y muestra metadatos detallados en la pestaña Detalles
 */
function verDetalleDisco(idDisco) {
    if (!datosXMLGlobal) return;

    const discos = datosXMLGlobal.getElementsByTagName("DISCO");
    let discoEncontrado = null;

    for (let i = 0; i < discos.length; i++) {
        if (discos[i].getAttribute("id") === idDisco) {
            discoEncontrado = discos[i];
            break;
        }
    }

    if (discoEncontrado) {
        document.getElementById("det-tipo").textContent = discoEncontrado.getElementsByTagName("TIPO")[0]?.textContent || "N/A";
        document.getElementById("det-titulo").textContent = discoEncontrado.getElementsByTagName("TITULO")[0]?.textContent || "N/A";
        document.getElementById("det-artista").textContent = discoEncontrado.getElementsByTagName("ARTISTA")[0]?.textContent || "N/A";
        document.getElementById("det-año").textContent = discoEncontrado.getElementsByTagName("AÑO")[0]?.textContent || "N/A";
        document.getElementById("det-pais").textContent = discoEncontrado.getElementsByTagName("PAIS")[0]?.textContent || "N/A";
        document.getElementById("det-discografia").textContent = discoEncontrado.getElementsByTagName("DISCOGRAFIA")[0]?.textContent || "N/A";
        document.getElementById("det-pistas").textContent = (discoEncontrado.getElementsByTagName("PISTAS")[0]?.textContent || "0") + " piezas";
        document.getElementById("det-precio").textContent = "$" + parseFloat(discoEncontrado.getElementsByTagName("PRECIO")[0]?.textContent || 0).toFixed(2) + " MXN";

        document.getElementById("contenedor-detalle-vacio").style.display = "none";
        document.getElementById("contenedor-detalle-activo").style.display = "block";

        navegar('detalles');
    }
}

/**
 * Alterna estados del arreglo de favoritos en memoria
 */
function alternarFavorito(idDisco) {
    const posicion = favoritosArray.indexOf(idDisco);
    if (posicion === -1) {
        favoritosArray.push(idDisco);
    } else {
        favoritosArray.splice(posicion, 1);
    }

    if (datosXMLGlobal) {
        procesarTabla(datosXMLGlobal);
        renderizarFavoritos();
    }
}

/**
 * Renderiza la vista del bloque de Favoritos
 */
function renderizarFavoritos() {
    const contenedor = document.getElementById("tabla-favoritos-contenedor");
    if (!contenedor) return;

    if (favoritosArray.length === 0 || !datosXMLGlobal) {
        contenedor.innerHTML = `<p class="text-muted text-center py-3"><i class="bi bi-star me-1"></i> No has añadido elementos a tu lista de favoritos todavía.</p>`;
        return;
    }

    const discos = datosXMLGlobal.getElementsByTagName("DISCO");
    let tableHTML = `
        <table>
            <thead>
                <tr>
                    <th>Formato</th>
                    <th>Título</th>
                    <th>Artista / Grupo</th>
                    <th>Año</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
    `;

    let count = 0;
    for (let i = 0; i < discos.length; i++) {
        let id = discos[i].getAttribute("id");
        if (favoritosArray.includes(id)) {
            let tipo = discos[i].getElementsByTagName("TIPO")[0]?.textContent || "N/A";
            let titulo = discos[i].getElementsByTagName("TITULO")[0]?.textContent || "N/A";
            let artista = discos[i].getElementsByTagName("ARTISTA")[0]?.textContent || "N/A";
            let año = discos[i].getElementsByTagName("AÑO")[0]?.textContent || "N/A";

            tableHTML += `
                <tr>
                    <td><strong>${tipo.toUpperCase()}</strong></td>
                    <td class="text-accent" style="font-weight:600;">${titulo}</td>
                    <td>${artista}</td>
                    <td>${año}</td>
                    <td>
                        <button onclick="alternarFavorito('${id}')" class="btn"><i class="bi bi-trash3 me-1"></i> Quitar</button>
                    </td>
                </tr>
            `;
            count++;
        }
    }

    tableHTML += `</tbody></table>`;
    contenedor.innerHTML = count > 0 ? tableHTML : `<p class="text-muted text-center py-3"><i class="bi bi-star me-1"></i> No has añadido elementos a tu lista de favoritos todavía.</p>`;
}

/**
 * Buzón de sugerencias integrado
 */
function procesarSugerencia(event) {
    event.preventDefault();

    const nombre = document.getElementById("sug-nombre").value.trim();
    const comentario = document.getElementById("sug-comentario").value.trim();
    const contenedorLista = document.getElementById("contenedor-sugerencias-lista");

    const nuevaSugerencia = {
        autor: nombre,
        texto: comentario,
        fecha: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    sugerenciasArray.unshift(nuevaSugerencia);
    contenedorLista.innerHTML = "";

    sugerenciasArray.forEach(item => {
        const divCard = document.createElement("div");
        divCard.className = "tarjeta-comentario-registro";
        divCard.innerHTML = `
            <p class="mb-2"><strong>${item.autor}</strong> <span class="text-muted small-info" style="float: right;"><i class="bi bi-clock me-1"></i>${item.fecha}</span></p>
            <p class="text-muted" style="font-size: 0.95rem;">${item.texto}</p>
        `;
        contenedorLista.appendChild(divCard);
    });

    document.getElementById("form-sugerencias").reset();
}

/**
 * Listas únicas y ordenadas de Artistas y Discográficas
 */
function procesarArtistasYDiscografias(xml) {
    const discos = xml.getElementsByTagName("DISCO");
    let listaArtistasRaw = [];
    let listaDiscografiasRaw = [];

    for (let i = 0; i < discos.length; i++) {
        let artista = discos[i].getElementsByTagName("ARTISTA")[0]?.textContent;
        let discografia = discos[i].getElementsByTagName("DISCOGRAFIA")[0]?.textContent;
        
        if (artista) listaArtistasRaw.push(artista.trim());
        if (discografia) listaDiscografiasRaw.push(discografia.trim());
    }

    const artistasUnicos = [...new Set(listaArtistasRaw)].sort();
    const discografiasUnicas = [...new Set(listaDiscografiasRaw)].sort();

    const ulArtistas = document.getElementById("lista-artistas");
    ulArtistas.innerHTML = "";
    artistasUnicos.forEach(artista => {
        let li = document.createElement("li");
        li.innerHTML = `<i class="bi bi-chevron-right me-2 text-accent"></i> ${artista}`;
        ulArtistas.appendChild(li);
    });

    const ulDiscografias = document.getElementById("lista-discografias");
    ulDiscografias.innerHTML = "";
    discografiasUnicas.forEach(disco => {
        let li = document.createElement("li");
        li.innerHTML = `<i class="bi bi-record-fill me-2 text-accent"></i> ${disco}`;
        ulDiscografias.appendChild(li);
    });
}

// Inicializar el sistema asegurando las restricciones correctas desde la carga inicial
window.onload = function() {
    actualizarVisibilidadPorSesion();
};
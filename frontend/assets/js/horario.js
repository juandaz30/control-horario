const mesAnterior = document.getElementById('mes-anterior');
const mesSiguiente = document.getElementById('mes-siguiente');
const modalDia = document.getElementById('modal-dia');
const horasDia = document.querySelectorAll('#horas th');
let diasCalendario = document.querySelectorAll('td:not(.hide)');
const informacionHora = document.getElementById('informacion-hora');
const tituloHoraSeleccionada = document.getElementById('hora-seleccionada');
const contenedorHorasAggAct = document.getElementById('contenedor-horas-agg-act');


// un diccionario que almacenará la hora y el día seleccionado
let seleccion = {
    dia: null,
    hora: null
}

pintarMes()

// función para mapear los días del mes y del año de la fecha en el front
function pintarMes(fecha=new Date()){
    // obtiene el caption ed la tabla y cambia su nombre al año y mes correspondiente
    const nombreMes = document.getElementById('nombre-mes')
    nombreMes.innerText = fecha.toLocaleString('es-ES', { year: 'numeric', month: 'long' })

    // obtiene el cuerpo de la tabla donde van a ir los días
    const tablaMes = document.getElementById('dias-mes')
    // calcula la cantidad de días del mes seleccionado y el día de la semana en la que empieza el mes
    const diasMes = new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate();
    const diaInicioMes = new Date(fecha.getFullYear(), fecha.getMonth(), 1).getDay();

    // se obtiene la fecha actual y se compara el año y el mes con el suministrado
    const hoy = new Date()
    const esMesActual = (fecha.getMonth() === hoy.getMonth() && fecha.getFullYear() === hoy.getFullYear());

    // obtiene el mes y el año de la fecha para guardar la información en cada <td>
    const mes = fecha.getMonth()+1;     // como es para el back, se guarda con indice 1
    const año = fecha.getFullYear()

    let i = 0
    let day = 1
    let contenido = '<tr>'
    while (true){
        let claseDiaActual = '';
        // si está en el mes y día actuales, agrega una clase al td del día actual
        if (esMesActual && day == hoy.getDate()) claseDiaActual = 'class="dia-actual"'
        // espera hasta el día de la semana en la que empieza el mes para empezar a llenar de números
        if(diaInicioMes > i++) contenido += '<td class="hide"></td>'
        else contenido += `<td ${claseDiaActual} data-fecha="${año}-${mes}-${day}">${day++}</td>`
        // cada semana se crea una fila distinta
        if(i % 7 == 0 && i != 0) contenido += `</tr><tr>`
        // itera hasta iterar sobre todos los días del mes y llena la tabla
        if (day > diasMes){
            tablaMes.innerHTML = `<tr>${contenido}</tr>`
            seleccion.dia = `${año}-${mes}-${1}`
            break;
        }
    }
    diasCalendario = document.querySelectorAll('td:not(.hide)');
}

// función para mapear las actividades de la hora seleccionada en el front
async function pintarHora(fecha) {
    try{
        // hace una petición con las actividades establecidas para la hora y el día
        const response = await (await fetch(`http://127.0.0.1:8000/obtener-tareas?fecha=${fecha.dia}&hora=${fecha.hora}`)).json()
        if (response['data']){
            // itera sobre cada actividad resultante
            for (const act of response['data']){
                // inyecta el contenedor y sus elementos por cada actividad
                // [0] es la descripción de la actividad, [1] el id de la actividad
                contenedorHorasAggAct.insertAdjacentHTML("beforeend", `
                <div class="contenedor-actividad">
                    <p class="actividad">${act[0]}</p>
                    <button class="editar-actividad" data-id="${act[1]}"></button>
                    <button class="eliminar-actividad" data-id="${act[1]}"></button>
                </div>
                `)
            }
            
            informacionHora.innerText = ''
        }
        else informacionHora.innerText = 'No se encontraron actividades para esta hora'

        // siempre inyecta un input para poder agregar tareas
        contenedorHorasAggAct.insertAdjacentHTML("beforeend", `
                <div class="contenedor-actividad">
                    <input class="actividad" id="input-nueva-tarea" type="text" placeholder="Nueva actividad"required>
                    <button id="btn-agregar-actividad-hora" type="button"></button>
                </div>
            `)
    }
    catch(err){
        console.error('No se pudo establecer conexión con el servidor', err.error)
    }
}

function limpiarHora(){
    // elimina todos los contenedores <div>
    const contenedoresActividades = document.querySelectorAll('.contenedor-actividad')
    for (const cont of contenedoresActividades) contenedorHorasAggAct.removeChild(cont)
}

async function agregarActividad(fecha, desc){
    try {
        // crea un objeto tarea para el servidor
        const tarea = {
            fecha: fecha.dia,
            hora: fecha.hora,
            desc: desc
        }

        // se desactiva el botón para evitar doble envío
        const btnAggActHora = document.getElementById('btn-agregar-actividad-hora');
        btnAggActHora.disabled = true;

        // agrega la actividad con el objeto tarea
        const response = await (await fetch('http://127.0.0.1:8000/agregar-tarea', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(tarea)
        })).json();

        if (response['status'] === 'success'){
            const contenedorInput =  btnAggActHora.parentElement
            // agrega el contenedor de la nueva tarea sin hacer una petición
            contenedorInput.insertAdjacentHTML("beforebegin",`
                <div class="contenedor-actividad">
                    <p class="actividad">${tarea.desc}</p>
                    <button class="editar-actividad" data-id="${response['id']}"></button>
                    <button class="eliminar-actividad" data-id="${response['id']}"></button>
                </div>
            `)
            // reinicia el estado del gran contenedor
            const inputNuevaTarea = contenedorInput.firstElementChild;
            inputNuevaTarea.value = '';
            informacionHora.innerText = '';
            btnAggActHora.disabled = false;
        }

    } catch(err) {
        console.error('Error al agregar actividad:', err.message)
    }
}

async function eliminarActividad(actividadId){
    try{
        // petición para eliminar una actividad mediante el ID
        const response = await (await fetch(`http://127.0.0.1:8000/eliminar-tarea/${actividadId}`, {
            method: 'DELETE'
        })).json();
        
        if (response['status'] === 'success'){
            // elimina el contenedor correspondiente sin hacer peticiones
            const containerActivity = document.querySelector(`button[data-id="${actividadId}"]`).parentElement;
            contenedorHorasAggAct.removeChild(containerActivity)
        }
    }
    catch (err){
        console.error(err.message)
    }
}

async function editarTarea(tareaId, nuevaDesc){
    try{
        const response = await (await fetch(`http://127.0.0.1:8000/modificar-tarea/${tareaId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({desc: nuevaDesc})
        })).json();
    }
    catch(err){
        console.error('No se pudo establecer conexión con el servidor', err.message)
    }
}

mesAnterior.addEventListener('click', () => {
    const ultimoDia = new Date(seleccion.dia)
    const nuevoMes = new Date(
        ultimoDia.getFullYear(),
        ultimoDia.getMonth() - 1, 1)
    pintarMes(nuevoMes)
})

mesSiguiente.addEventListener('click', () => {
    const ultimoDia = new Date(seleccion.dia)
    const nuevoMes = new Date(
        ultimoDia.getFullYear(),
        ultimoDia.getMonth() + 1, 1)
    pintarMes(nuevoMes) 
})

diasCalendario.forEach(dia => {
    dia.addEventListener('click', e => {
        const diaSeleccionado = e.target
        // guarda el día del mes que se seleccionó
        seleccion.dia = diaSeleccionado.getAttribute('data-fecha')
        // muestra el modal para modificar las actividades del día
        modalDia.showModal()

        tituloHoraSeleccionada.innerHTML = `<span>${seleccion.dia}</span><span></span>`
    })  
})


horasDia.forEach(hora => {
    hora.addEventListener('click', async e => {
        const horaSeleccionada = e.target
        if (seleccion.hora !== horaSeleccionada.innerText){
            // guarda la hora del día que se seleccionó
            seleccion.hora = horaSeleccionada.innerText

            // cambia el titulo a la hora
            tituloHoraSeleccionada.lastChild.innerText = seleccion.hora;
            limpiarHora()
            await pintarHora(seleccion)
        }
    })
})

contenedorHorasAggAct.addEventListener('click', async e => {
    e.stopPropagation()
    // si es el botón de agregar checkea validez del input y agrega la actividad
    if (e.target.id === 'btn-agregar-actividad-hora'){
        const inputNuevaTarea = document.getElementById('input-nueva-tarea');
        if (inputNuevaTarea.checkValidity()) await agregarActividad(seleccion, inputNuevaTarea.value)
        else inputNuevaTarea.reportValidity()
    }
    // si es el botón de eliminar solo pues borra la actividad xd
    else if (e.target.classList.contains('eliminar-actividad')){
        eliminarActividad(e.target.getAttribute('data-id'))
    }
    // si es el botón de editar
    else if (e.target.classList.contains('editar-actividad')){
        const descripcionTarea = e.target.previousElementSibling

        if (e.target.classList.contains('confirmar-edicion')){
            if (descripcionTarea.getAttribute('original') !== descripcionTarea.innerText){
                editarTarea(e.target.getAttribute('data-id'), descripcionTarea.innerText)
            }
            e.target.classList.remove('confirmar-edicion')
            descripcionTarea.contentEditable = false
            descripcionTarea.style.fontWeight = 'bold'
            descripcionTarea.style.color = 'var(--smoky)' 
        }

        else{
            e.target.classList.add('confirmar-edicion')

            descripcionTarea.setAttribute('original', descripcionTarea.innerText)
            descripcionTarea.contentEditable = true
            descripcionTarea.style.fontWeight = 'normal'
            descripcionTarea.style.color = 'black'
            descripcionTarea.focus();

            descripcionTarea.addEventListener('blur', (ev) => {
                const elementoClick = ev.relatedTarget;
                if (elementoClick !== e.target){
                    e.target.classList.remove('confirmar-edicion')
                    descripcionTarea.contentEditable = false
                    descripcionTarea.style.fontWeight = 'bold'
                    descripcionTarea.style.color = 'var(--smoky)' 
                }
            }, {once: true})
        }
    }
})

modalDia.addEventListener('close', () => {
    tituloHoraSeleccionada.innerHTML = '';
    limpiarHora()
    informacionHora.innerText = 'La información de la hora seleccionada se mostrará acá'
})




const contenidoDisciplinas = document.getElementById('contenido-disciplinas');
const modalDisciplina = document.getElementById('modal-disciplina');
const modalConfirmarEliminar = document.getElementById('modal-confirmar-eliminar')
const formDisciplina = document.getElementById('form-disciplina')
const btnsCerrarModal = document.querySelectorAll('.btn-cerrar-modal')
const opcionesDisciplina = document.querySelectorAll('.opcion-disciplina')
const metaRutina = document.getElementById('meta')
const contBtnsConfEl = document.getElementById('contenedor-botones-confirmacion-eliminar')
const contDiscEliminar = document.getElementById('contenedor-disciplinas-eliminar')
const formAvanceDisciplina = document.getElementById('form-avance-disciplina')
const modalEliminarAvance = document.getElementById('modal-eliminar-avance')
const btnEliminarAvance = document.getElementById('btn-eliminar-avance');
const modalAvanceDisciplina = document.getElementById('modal-avance-disciplina');
const avanceFaltante = document.getElementById('avance-faltante')
const mesAnterior = document.getElementById('mes-anterior');
const mesSiguiente = document.getElementById('mes-siguiente');

let dias = 0
let seleccion = null

// función para mostrar toda la información del mes respecto a las disciplinas
async function pintarMes(fecha=new Date()){
    // obtiene la primera fila de los días
    const diasMesTabla = document.getElementById('dias-mes')
    // limpia todo el contenido antes de pintar
    diasMesTabla.innerHTML = '<th class="hide"></th>';
    contenidoDisciplinas.innerHTML = '';
    // se cambia el título del nombre del mes y el año para que se vea bonito
    const nombreMes = document.getElementById('nombre-mes')
    nombreMes.innerText = fecha.toLocaleString('es-ES', { year: 'numeric', month: 'long' })
    // obtiene la cantidad de días que tiene el mes
    const diasMes = new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate();
    const fechaActual = new Date()
    // pinta todos los números del mes
    for (let i=1; i<=diasMes; i++){
        // si es el mismo año, mes y día, resalta la casilla
        if (fecha.getFullYear() === fechaActual.getFullYear() && fecha.getMonth() === fechaActual.getMonth() && fechaActual.getDate() === i){
            diasMesTabla.insertAdjacentHTML("beforeend", `<th style="background-color: var(--periwinkle)">${i}</th>`)
            continue
        }
        diasMesTabla.insertAdjacentHTML("beforeend", `<th>${i}</th>`)
    }

    //actualiza variables globales
    dias = diasMes
    seleccion = `${fecha.getFullYear()}-${fecha.getMonth()+1}`

    // realiza un GET para obtener todas las disciplinas
    const responseDisciplinas = await (await fetch('http://127.0.0.1:8000/obtener-disciplinas')).json()

    if (responseDisciplinas['status'] === 'success' && responseDisciplinas['data']){
        // itera sobre las disciplinas obtenidas
        for (const disciplina of responseDisciplinas['data']){
            // obtiene los avances hechos en cada rutina
            const responseAvances = await (await fetch(`http://127.0.0.1:8000/obtener-avances-disciplina?disciplina_id=${disciplina[0]}`)).json()
            if (responseAvances['status'] === 'success'){
                // obtiene las fechas registradas de avances
                const fechas = responseAvances['data']?responseAvances['data'].map(avance => avance[1]):[]
                // crea el contenido de cada campo para cada dia 
                let cumplimientoDisciplinas = ''
                for (let i=1; i<=diasMes; i++){
                    // busca los días que tienen una actividad y los guarda con mayor información
                    if (fechas.includes(`${seleccion}-${i}`)){
                        const index = fechas.indexOf(`${seleccion}-${i}`)
                        const avanceId = responseAvances['data'][index][0]
                        const avance = responseAvances['data'][index][2]
                        cumplimientoDisciplinas += `<td class="cumplimiento-rutinas completado" rutina-id="${disciplina[0]}" data-fecha="${seleccion}-${i}" avance-id="${avanceId}" style="background-color: var(--strpink)"><p style="text-align: center; pointer-events: none">${avance}</p></td>`
                    }
                    else{
                        cumplimientoDisciplinas += `<td class="cumplimiento-rutinas" rutina-id="${disciplina[0]}" data-fecha="${seleccion}-${i}"></td>`
                    }
                }

                // inyecta el contenido de la rutina y un input para seleccionarla
                contenidoDisciplinas.insertAdjacentHTML('beforeend',    `<tr>
                                                                            <td class="contenedor-rutina">
                                                                                <input type="checkbox" class="eliminar-rutina">
                                                                                <input type="text" class="desc-rutinas" og-value="${disciplina[1]}" value="${disciplina[1]}" rutina-id="${disciplina[0]}" disabled>
                                                                            </td>
                                                                            ${cumplimientoDisciplinas}
                                                                        </tr>`);
            }
        }
    }
    // siempre agrega los botones de control al final
    contenidoDisciplinas.insertAdjacentHTML("beforeend",    `<tr>
                                                            <td class="hide"></td>
                                                            <td colspan="4" class="hide">
                                                                <button id="btn-eliminar-rutina" class="delete-btn"></button>
                                                            </td>
                                                            <td colspan="4" class="hide">
                                                                <button id="btn-editar-rutina" class="edit-btn"></button>
                                                            </td>
                                                            <td colspan="4" class="hide">
                                                                <button id="btn-agregar-rutina" class="confirm-btn"></button>
                                                            </td>
                                                        </tr>`)
}

// función para agregar una disciplina
async function agregarDisciplina(disciplina){
    try{
        // hace un POST con el objeto de tipo rutina para agregarla
        const response = await (await fetch('http://127.0.0.1:8000/agregar-disciplina',{
            method: 'POST',
            headers:{
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(disciplina)
        })).json();

        if (response['status'] === 'success'){
            modalDisciplina.close()

            // usa la variable global para obtener los días del mes que está pintado actualmente
            let cumplimientoDisciplinas = ''
            for (let i=1; i<=dias; i++){
                // agrega al front la información de las celdas de la rutina agregada (con lo que devuelve el POST)
                cumplimientoDisciplinas += `<td class="cumplimiento-rutinas" rutina-id="${response['id']}" data-fecha="${seleccion}-${i}"></td>`
            }
            const contenedorBtn = contenidoDisciplinas.lastElementChild
            // agrega la descripción un el checkbox
            contenedorBtn.insertAdjacentHTML("beforebegin", `<tr>
                                                                <td class="contenedor-rutina">
                                                                    <input type="checkbox" class="eliminar-rutina">
                                                                    <input type="text" class="desc-rutinas" og-value="${disciplina.desc}" value="${disciplina.desc}" rutina-id="${response['id']}" disabled>
                                                                </td>
                                                                ${cumplimientoDisciplinas}
                                                            </tr>`)
        }
    }
    catch(err){
        console.error('No se pudo agregar la rutina', err.message)
    }
}

// función para editar la descripción de una rutina existente
async function editarDisciplina(disciplinaId, nuevaDesc){
    try{
        // hace un PATCH cambiando la descripción de la rutina con el id suministrado
        const response = await (await fetch(`http://127.0.0.1:8000/modificar-disciplina/${disciplinaId}`, 
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({desc: nuevaDesc})
            }
        )).json();
    }
    catch (err){
        console.error('Algo falló modificando la disciplina', err.message)
    }
}

// función para eliminar una rutina
async function eliminarDisciplina(disciplinaId){
    try{
        // hace la petición DELETE con el id de la rutina
        const response = await (await fetch(`http://127.0.0.1:8000/eliminar-disciplina/${disciplinaId}`,
            {method: 'DELETE'}
        )).json()
        if (response['status'] === 'success'){
            // si todo se sale bien se elimina toda la fila que contenia la rutina
            const filaRutina = contenidoDisciplinas.querySelector(`td.cumplimiento-rutinas[rutina-id="${disciplinaId}"]`).parentElement
            contenidoDisciplinas.removeChild(filaRutina)
        }
    }
    catch(err){
        console.error('No se pudo eliminar la disciplina', err.message)
    }
}

// función para agregar un avance en una disciplina
async function agregarAvanceDisciplina(avanceDisciplina){
    try{
        const response = await (await fetch('http://127.0.0.1:8000/agregar-avance-disciplina', {
            method: 'POST',
            headers:{
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(avanceDisciplina) 
        })).json();

       if (response['status'] === 'success'){
            const diaAvance = document.querySelector(`td[rutina-id="${avanceDisciplina['disciplinaId']}"][data-fecha="${avanceDisciplina['fecha']}"]`)
            diaAvance.setAttribute('avance-id', response['id'])
            diaAvance.innerHTML = `<p style="text-align: center; pointer-events: none">${avanceDisciplina['avance']}</p>`
        }
    }
    catch (err){
        console.error('Hubo un error al agregar un avance en la disciplina', err.message)
    }
}

async function eliminarAvanceDisciplina(avanceId){
    try{
        const response = await fetch(`http://127.0.0.1:8000/eliminar-avance/${avanceId}`, {
            method: 'DELETE'
        })
    }
    catch(err){
        console.error('Hubo un error al eliminar el avance', error.message)
    }
}

// obtiene la métrica de medición de una disciplina
async function obtenerMetrica(disciplinaId){
    try{
        // devuelve la metrica de una disciplia a través de su id reutilizando un endpoint
        const response = await (await fetch(`http://127.0.0.01:8000/obtener-disciplina?disciplina_id=${disciplinaId}`)).json()
        if (response['status'] === 'success' && response['data']){
            return response['data'][3];
        }
    }
    catch (err){
        console.error('Hubo un error al obtener la métrica de la disciplina')
    }
}

async function obtenerAvanceFaltante(disciplina_id){
    try{
        // devuelve un string con información de avance total de una disciplina y la cantidad faltante (si es una meta)
        const response = await (await fetch(`http://127.0.0.1:8000/obtener-avance-faltante?disciplina_id=${disciplina_id}`)).json()
        if (response['status'] === 'success'){
            let mensaje = `Avance total realizado: <span style="font-weight:bold">${response['data'][0]}</span>`;
            mensaje += response['data'][1]?`<br>Avance faltante: <span style="font-weight:bold">${response['data'][1]}</span>`:'';
            return mensaje
        }
    }
    catch(err){
        console.error('Hubo un error al obtener los avances y faltantes de la disciplina', err.message)
    }
}

// listener que abarca todo el div que contiene la tabla xd (esto está terrible)
contenidoDisciplinas.addEventListener('click', async e => {
    if (e.target.id === 'btn-agregar-rutina'){
        // si presionó el botón verde se abre el modal para agregar una rutina
        modalDisciplina.showModal()
    }
    else if (e.target.id === 'btn-editar-rutina'){
        // si se presiona el botón amarillo (el de editar) pasan un par de cosas
        // obtiene los 3 botones del DOM
        const botonEditar = e.target;
        const botonAgregar = document.getElementById('btn-agregar-rutina')
        const botonEliminar = document.getElementById('btn-eliminar-rutina')
        // obtiene la lista de las descripciones de las rutinas (inputs)
        const descRutinas = document.querySelectorAll('.desc-rutinas');
        
        // oculta (o muestra) los botones verde y rojo
        botonEliminar.parentElement.hidden = !botonEliminar.parentElement.hidden;
        botonAgregar.parentElement.hidden = !botonAgregar.parentElement.hidden;
        // si el botón amarillo se presionó una segunda vez
        if (botonEditar.classList.contains('editando')){
            descRutinas.forEach(async rutina => {
                // vuelve a deshabilitar y a poner de smoky las descripciones
                rutina.disabled = true
                rutina.style.color = 'var(--smoky)'
                // actualiza todas las rutinas que tengan el texto diferente al original
                if (rutina.value !== rutina.getAttribute('og-value')){
                    // edita la rutina con el id con la nueva descripcion
                    await editarDisciplina(rutina.getAttribute('rutina-id'), rutina.value)
                }
            })
            // quita la clase para la siguiente iteración
            botonEditar.classList.remove('editando')
        }
        // si el botón amarilo se presionó por primera vez
        else{
            descRutinas.forEach(rutina => {
                // a todas las descripciones las habilita, las pone negras y...
                rutina.disabled = false
                rutina.style.color = 'black'
                //...cuando hay un cambio en cualquiera, se pone azul si el texto es diferente del original
                rutina.addEventListener('input', () => {
                    if (rutina.value === rutina.getAttribute('og-value')){
                        rutina.style.color = 'black';
                    }
                    else rutina.style.color = 'var(--strpink)';
                })
            })
            // se agrega la clase para la segunda vez que se presione el botón
            botonEditar.classList.add('editando')
        }
    }
    else if (e.target.id === 'btn-eliminar-rutina'){
        // si se presiona el botón rojo se obtienen todos los checkbox de las rutinas que están marcados
        const seleccionados = document.querySelectorAll('.eliminar-rutina:checked')
        // confirma que haya al menos uno chequeado, sino pues no hace nada xd
        if (seleccionados.length > 0){
            seleccionados.forEach(sel => {
                // por cada descripcion marcada, se inserta una replica del input con la descripción dentro del modal
                contDiscEliminar.insertAdjacentHTML('beforeend', `<input type="text" class="desc-rutinas" value="${sel.nextElementSibling.value}" disabled>`)
            })
            // abre el modal y abre un listener del botón de confirmación
            modalConfirmarEliminar.showModal()
            contBtnsConfEl.addEventListener('click', e => {
                // si es el botón rojo (cancelar) se cierra el modal
                if (e.target.classList.contains('delete-btn')){
                    modalConfirmarEliminar.close()
                }
                // si es el botón verde (confirmar)
                else if (e.target.classList.contains('confirm-btn')){
                    seleccionados.forEach(sel => {
                        // obtiene le id de todas las rutinas seleccionadas y elimina todo alv
                        const rutinaId = sel.nextElementSibling.getAttribute('rutina-id')
                        eliminarDisciplina(rutinaId)
                    })
                    // cierra el modal (caballero hace lo suyo y se retira) (matenme)
                    modalConfirmarEliminar.close()
                }
            })
        }
        
    }
    else if (e.target.classList.contains('cumplimiento-rutinas')){
        // si no es NINGÚN BOTÓN XD, sino una celda de un día, entonces...
        const casilla = e.target
        // pinta de azul si está completado, lo despinta si no
        if (!casilla.classList.contains('completado')){
            const avanceRealizado = document.getElementById('avance-disciplina')
            // cambia el placeholder del campo para indicar la métrica de la disciplina
            const metrica = await obtenerMetrica(casilla.getAttribute('rutina-id'))
            // cambia el placeholder y el texto del label de forma personalizada
            avanceRealizado.placeholder = `¿Cuánto avanzaste en la meta? Medida: ${metrica}`
            formAvanceDisciplina.querySelector('label').innerText = `Avance de la disciplina en el día ${casilla.getAttribute('data-fecha').split('-')[2]}`
            // abre el modal para llenar el registrar el avance en la disciplina
            modalAvanceDisciplina.showModal()
            // cambia las estadísticas según lo avanzado y lo faltante
            avanceFaltante.innerHTML = await obtenerAvanceFaltante(casilla.getAttribute('rutina-id'))
            // agrega un avance a una disciplina
            formAvanceDisciplina.onsubmit = async e => {
                e.preventDefault()
                const avance = document.getElementById('avance-disciplina');
                // crea el objeto para agregar un avance
                let objAvanceDisciplina = {
                    disciplinaId: casilla.getAttribute('rutina-id'),
                    fecha: casilla.getAttribute('data-fecha'),
                    avance: avance.value
                }
                avance.value = 0
                await agregarAvanceDisciplina(objAvanceDisciplina)
                modalAvanceDisciplina.close();
                // cambia el fondo de la casilla a azul
                casilla.style.backgroundColor = 'var(--strpink)'
                // alterna la clase 'completado' cada vez que se agrega un avance
                casilla.classList.toggle('completado')
            }
        }
        else{
            const btnEliminarAvance = document.getElementById('btn-eliminar-avance');
            // se abre el modal para confirmar la eliminación del avance
            modalEliminarAvance.showModal()
            btnEliminarAvance.onclick = async () => {
                modalEliminarAvance.close()
                // elimina el avance y restablece la celda
                await eliminarAvanceDisciplina(casilla.getAttribute('avance-id'))
                casilla.style.backgroundColor = 'transparent';
                casilla.innerHTML = '';
                casilla.classList.toggle('completado')
                casilla.removeAttribute('avance-id');
            }
        }
    }
})

// agrega la disciplina a la base de datos con la información del formulario
formDisciplina.addEventListener('submit', async e => {
    // cuando se presiona el botón verde en el formulario para agregar una rutina 
    e.preventDefault()

    // obtiene todos los inputs del formulario para obtener su valor
    const inputs = formDisciplina.querySelectorAll('input');

    // arma un objeto de tipo rutina para el servidor con la información de cada campo
    const rutina = {
        desc: inputs[0].value,
        tipo: inputs[1].checked?inputs[1].value:inputs[2].value,
        unidad: inputs[3].value,
        meta: inputs[4].value
    }
    // agrega la rutina juasjuas
    await agregarDisciplina(rutina)

})

// intercambia estados entre escoger una rutina o una meta para agregar
opcionesDisciplina.forEach(opcion => {
    opcion.addEventListener('change', e => {
        const seleccionRutina = e.target.id === 'disciplina-rutina';
        // se cambia la habilitación de la meta, el requerido y el placeholder
        metaRutina.disabled = seleccionRutina
        metaRutina.required = !seleccionRutina
        metaRutina.value = seleccionRutina?-1:'';
    })
})


// cierra los modales correspondientes a cada botón rojo con propagación
btnsCerrarModal.forEach(btn => {
    btn.addEventListener('click', () => btn.closest('dialog').close())
})

// reseta el modal form cuando se cierra
modalDisciplina.addEventListener('close', () => {
    // cuando se cierra el modal de agregar una rutina los campos de los inputs toman su valor por defecto
    const inputs = modalDisciplina.querySelectorAll('input')
    inputs[1].checked = false
    inputs[4].disabled = false
    inputs[4].placeholder = '¿Cuántas unidades necesitas para terminar?'
    inputs.forEach(input => {
        input.value = ''
    })
})

// resetea el modal de eliminar una disciplina
modalConfirmarEliminar.addEventListener('close', () => {
    // vacia el contenedor de rutinas dentro del modal de eliminar cada vez que se cierra
    contDiscEliminar.innerHTML = '';
})

mesAnterior.addEventListener('click', () => {
    const [año, mes] = seleccion.split('-').map(Number);
    
    const nuevoMes = new Date(año, mes - 2, 1);
    pintarMes(nuevoMes);
});

mesSiguiente.addEventListener('click', () => {
    const [año, mes] = seleccion.split('-').map(Number);
    
    const nuevoMes = new Date(año, mes, 1);
    pintarMes(nuevoMes);
});

// EJECUCIÓN DEL PROGRAMA
pintarMes();
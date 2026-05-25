import sqlite3
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel      # se encarga de hacer validaciones de la data ingresada en los metodos POST
import os
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

BASE_DIR = os.path.dirname(os.path.abspath(__file__)) # obtiene la ruta de la carpeta actual (backend)
DB_PATH = os.path.join(BASE_DIR, "data", "data.db") # agrega la ubicación de la bd


# crea la instancia del servidor
app = FastAPI()

# sin esto, el navegador bloquea la conexión por seguridad (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_methods=["*"],
    allow_headers=["*"],
)


# genera una clase que gereda de BaseModel, eso hace que, al recibir la data (un JSON) del post, va a verificar que tenga las mismas llaves (atributos)
class Tarea (BaseModel):
    fecha: str
    hora: str
    desc: str

class Modificar (BaseModel):
    desc: str

class Disciplina(BaseModel):
    desc: str
    tipo: str
    unidad: str
    meta: int

class AvanceDisciplina(BaseModel):
    disciplinaId: int
    fecha: str
    avance: int


def init_bd():
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS tareas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fecha VARCHAR(10),
            hora VARCHAR(5),
            desc VARCHAR(50)
        )
    ''')
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS disciplinas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            desc TEXT,
            tipo VARCHAR(10),
            unidad TEXT,
            meta INTEGER
        )
    ''') # el tipo es 'Rutina' o 'Meta'
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS avances_disciplinas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            id_disciplina INTEGER,
            fecha VARCHAR(10),
            avance INTEGER,
            FOREIGN KEY (id_disciplina) REFERENCES rutinas(id) ON DELETE CASCADE
        )
    ''')
    bd.commit()
    bd.close()

def eliminar_tablas():
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    cursor.execute('''
        DROP TABLE tareas;
    ''')
    cursor.execute('''
        DROP TABLE disciplinas;
    ''')
    cursor.execute('''
        DROP TABLE seguimiento_disciplinas;
    ''')
    bd.commit()
    bd.close()

# crea la ruta principal (la raíz /) para que dispare el archivo horario.html (para docker)
@app.get("/")
def read_root():
    return FileResponse("frontend/horario.html")

@app.get("/obtener-tareas")     # decorador que define la ruta para el GET
def obtener_tarea(fecha: str, hora: str):   # función que se ejecuta cuando reciba peticiones, fecha y hora son QUERY PARAMETERS
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    tarea = cursor.execute(f'''
        SELECT desc, id FROM tareas
        WHERE fecha = ?
        AND hora = ?
    ''', (fecha, hora)).fetchall()    # fetch guarda los resultados de la consulta en la variable
    bd.close()
    if len(tarea) == 0:
        tarea = None
    return {
        'status': 'success',
        'data': tarea,
    }

@app.post("/agregar-tarea")
def agregar_tarea(tarea: Tarea):    # compara el elemento recibido con la clase Tarea 
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    cursor.execute('''
        INSERT INTO tareas (fecha, hora, desc)
        VALUES(?, ?, ?)
    ''', (tarea.fecha, tarea.hora, tarea.desc))

    nuevo_id = cursor.lastrowid
    bd.commit()
    bd.close()
    return {
        'status': 'success',
        'id': nuevo_id
    }

@app.delete("/eliminar-tarea/{tarea_id}")
def eliminar_tarea(tarea_id: int):
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    cursor.execute('''
        DELETE FROM tareas 
        WHERE id = ?
    ''', (tarea_id,))
    bd.commit()
    bd.close()
    return {
        'status': 'success'
    }

@app.patch("/modificar-tarea/{tarea_id}")
def modifica_tarea(tarea_id: int, data: Modificar):
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    cursor.execute('''
        UPDATE tareas
        SET desc = ?
        WHERE id = ? 
    ''', (data.desc, tarea_id))
    bd.commit()
    bd.close()
    return{
        'status': 'success'
    }

@app.get("/obtener-disciplinas")
def obtener_disciplinas(): 
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    disciplinas = cursor.execute('''
        SELECT * from disciplinas
    ''').fetchall()    # fetch guarda los resultados de la consulta en la variable
    bd.close()
    if len(disciplinas) == 0:
        disciplinas = None
    return {
        'status': 'success',
        'data': disciplinas,
    }

@app.get("/obtener-disciplina")
def obtener_disciplina(disciplina_id: int):
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    disciplina = cursor.execute('''
        SELECT * FROM disciplinas
        WHERE id = ?
    ''', (disciplina_id,)).fetchone()
    bd.commit()
    bd.close()
    return {
        'status': 'success',
        'data': disciplina
    }

@app.post("/agregar-disciplina")
def agregar_disciplina(disciplina: Disciplina):
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    cursor.execute('''
        INSERT INTO disciplinas (desc, tipo, unidad, meta)
        VALUES(?, ?, ?, ?)
    ''', (disciplina.desc, disciplina.tipo, disciplina.unidad, disciplina.meta)
    )
    nuevo_id = cursor.lastrowid
    bd.commit()
    bd.close()
    return {
        'status': 'success',
        'id': nuevo_id
    }

@app.patch("/modificar-disciplina/{disciplina_id}")
def modificar_disciplina(disciplina_id: int, data: Modificar):
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    cursor.execute('''
        UPDATE disciplinas
        SET desc = ?
        WHERE id = ? 
    ''', (data.desc, disciplina_id))
    bd.commit()
    bd.close()
    return{
        'status': 'success'
    }

# elimina la disciplina y todos los avances relacionados
@app.delete("/eliminar-disciplina/{disciplina_id}")
def eliminar_disciplina(disciplina_id: int):
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    cursor.execute('''
        DELETE FROM disciplinas
        WHERE id = ?         
    ''', (disciplina_id,))
    cursor.execute('''
        DELETE FROM avances_disciplinas
        WHERE id_disciplina = ?
    ''', (disciplina_id,))
    bd.commit()
    bd.close()
    return{
        'status': 'success'
    }

@app.get("/obtener-avances-disciplina")
def obtener_avances_disciplina(disciplina_id: int):
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    avances = cursor.execute('''
        SELECT id, fecha, avance 
        FROM avances_disciplinas
        WHERE id_disciplina = ?
    ''', (disciplina_id,)).fetchall()
    if len(avances) == 0:
        avances = None
    bd.close()
    return {
        'status': 'success',
        'data': avances
    }

@app.post("/agregar-avance-disciplina")
def agregar_avance_disciplina(avance_disciplina: AvanceDisciplina):
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    cursor.execute('''
        INSERT INTO avances_disciplinas (id_disciplina, fecha, avance)
        VALUES (?, ?, ?)
    ''', (avance_disciplina.disciplinaId, avance_disciplina.fecha, avance_disciplina.avance)
    )
    nuevo_id = cursor.lastrowid
    bd.commit()
    bd.close()
    return {
        'status': 'success',
        'id': nuevo_id
    }

@app.delete("/eliminar-avance/{avance_id}")
def eliminar_avance(avance_id: int):
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    cursor.execute('''
        DELETE FROM avances_disciplinas
        WHERE id = ?
    ''', (avance_id,))
    bd.commit()
    bd.close()
    return {
        'status': 'success'
    }

@app.get("/obtener-avance-faltante")
def obtener_avance_faltante(disciplina_id: int):
    bd = sqlite3.connect(DB_PATH)
    cursor = bd.cursor()
    meta = cursor.execute('''
        SELECT meta
        FROM disciplinas
        WHERE id = ?
    ''', (disciplina_id,)).fetchone()
    avances = cursor.execute('''
        SELECT avance
        FROM avances_disciplinas
        WHERE id_disciplina = ?
    ''', (disciplina_id,)).fetchall()
    bd.close()
    data = []
    avance_total = sum(list(map(lambda avance:avance[0], avances)))
    data.append(avance_total)
    if meta[0] > 0:
        data.append(meta[0] - data[0]) 
    return {
        'status': 'success',
        # 0: los avances totales
        # 1: la cantidad faltante para acabar (solo aplica en metas)
        'data': data
    }

# le dice a FastAPI que reconozca la carpeta del front para archivos CSS y JS
app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")


init_bd()
if __name__ == "__main__":
    # eliminar_tablas()
    import uvicorn
    # recibe y responde petición desde cualquier cualquier red o interfaz
    uvicorn.run("backend.app:app", host="0.0.0.0", port=8000)
    # llama a la base de datos apenas se corre el servidor


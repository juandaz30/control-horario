# 1. Traer una plantilla de Linux limpia que ya viene con Python instalado
FROM python:3.11-slim

# 2. Crear una carpeta interna en ese Linux llamada /app para meter el proyecto
WORKDIR /app

# 3. Copiar tu lista de mercado (requirements.txt) dentro de esa carpeta
COPY requirements.txt .

# 4. Decirle a Python que instale las librerías de la lista dentro de Docker
RUN pip install --no-cache-dir -r requirements.txt

# 5. Copiar TODO el código de tu proyecto actual dentro del contenedor de Docker
COPY . .

# 6. Avisar que el contenedor va a usar el puerto 8000 para comunicarse
EXPOSE 8000

# 7. El comando para prender tu servidor Uvicorn automáticamente al arrancar
CMD ["uvicorn", "backend.app:app", "--host", "0.0.0.0", "--port", "8000"]
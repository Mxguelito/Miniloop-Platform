# AURALOVI

### Tu barrio, más cerca.

**AURALOVI** es una plataforma digital en desarrollo que busca conectar a los vecinos con los comercios, repartidores y servicios de su comunidad.

El proyecto se desarrolla como parte de la formación en la carrera de **Analista en Sistemas**, aplicando conocimientos de desarrollo web, bases de datos, programación orientada a objetos y arquitectura de software.

Esta versión se presenta para el **Trabajo Parcial 2 de Diseño de Sistemas**, con el objetivo de demostrar el funcionamiento de la aplicación y la implementación de patrones de diseño.

**Repositorio oficial (nombre técnico histórico):** [AURALOVI Platform](https://github.com/Mxguelito/Miniloop-Platform)

---

## 1. Objetivo

Construir una solución que facilite las compras, los pedidos y la interacción entre los distintos participantes de una comunidad, priorizando la simplicidad y la facilidad de uso.

## 2. Funcionalidades

- **Autenticación:** registro, inicio de sesión y gestión del perfil de usuario.
- **Comercios:** creación y administración de comercios.
- **Productos:** publicación y gestión de productos.
- **Pedidos:** creación, seguimiento y administración de pedidos.
- **Delivery:** gestión de entregas y confirmación mediante código.
- **Consorcios:** creación de consorcios y generación de invitaciones para nuevos integrantes.
- **Administración:** panel de Super Admin con información y estadísticas generales.

El acceso a determinadas funcionalidades depende del rol y los permisos del usuario.

## 3. Tecnologías utilizadas

| Frontend | Backend | Base de datos |
|---|---|---|
| React | Python | PostgreSQL |
| TypeScript | FastAPI | SQLAlchemy |
| Vite | Pydantic | Alembic |

También se utilizan **JWT** para la autenticación y **pytest** para las pruebas automatizadas.

## 4. Estructura del proyecto

```text
TRAINING/
├── backend/
│   ├── alembic/
│   ├── controllers/
│   ├── core/
│   ├── dependencies/
│   ├── models/
│   ├── repositories/
│   ├── routers/
│   ├── schemas/
│   ├── services/
│   ├── strategies/
│   ├── tests/
│   ├── utils/
│   ├── .env.example
│   ├── database.py
│   ├── main.py
│   └── requirements.txt
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── pages/
│       ├── services/
│       └── styles/
├── README.md
└── miniloop_tp2.sql
```

**Nota:** el archivo `miniloop_tp2.sql` se proporciona con la entrega académica y no necesariamente está incluido en el repositorio público.

## 5. Requisitos

Para ejecutar el proyecto localmente se necesita:

- Python y pip.
- Node.js y npm.
- PostgreSQL.
- pgAdmin 4 (opcional, para administrar la base de datos).

Las siguientes instrucciones están orientadas a **Windows y PowerShell**.

## 6. Instalación y configuración

### Paso 1. Obtener el proyecto

Clonar el repositorio:

```powershell
git clone https://github.com/Mxguelito/Miniloop-Platform.git
```

Ingresar a la carpeta:

```powershell
cd Miniloop-Platform
```

### Paso 2. Preparar la base de datos

La entrega académica incluye `miniloop_tp2.sql`, que contiene la estructura y los datos utilizados para la demostración.

1. Abrir pgAdmin 4.
2. Crear una base de datos vacía llamada `fullstack_training`.
3. Abrir una terminal con acceso a `psql`.
4. Ejecutar el siguiente comando, reemplazando la ruta por la ubicación real del archivo:

```powershell
psql -U postgres -d fullstack_training -f "RUTA_DEL_ARCHIVO\miniloop_tp2.sql"
```

5. Ingresar la contraseña de PostgreSQL cuando se solicite.
6. Verificar que las tablas y los registros se hayan importado correctamente.

**Importante:** restaurar el archivo en una base de datos nueva y vacía para evitar conflictos con tablas existentes.

### Paso 3. Configurar el backend

Abrir una terminal dentro de `backend`:

```powershell
cd backend
```

Crear el entorno virtual:

```powershell
python -m venv .venv
```

Activarlo:

```powershell
.\.venv\Scripts\Activate.ps1
```

Instalar las dependencias:

```powershell
pip install -r requirements.txt
```

Crear un archivo `.env` dentro de `backend`, utilizando `.env.example` como referencia.

Ejemplo de configuración:

```env
DATABASE_URL=postgresql+psycopg://postgres:TU_CONTRASENA@localhost:5432/fullstack_training
SECRET_KEY=reemplazar_por_una_clave_aleatoria_segura
```

El controlador indicado en `DATABASE_URL` debe coincidir con el instalado en el entorno Python.

**Seguridad:** el archivo `.env` contiene información privada y está excluido de Git mediante `.gitignore`. No debe subirse a GitHub.

Iniciar el servidor:

```powershell
python -m uvicorn main:app --reload
```

**Backend:** http://127.0.0.1:8000

**Documentación interactiva de la API:** http://127.0.0.1:8000/docs

### Paso 4. Configurar el frontend

Abrir una segunda terminal desde la raíz del proyecto e ingresar a `frontend`:

```powershell
cd frontend
```

Instalar las dependencias:

```powershell
npm install
```

Iniciar la aplicación:

```powershell
npm run dev
```

Abrir en el navegador:

**http://localhost:5173**

Mantener abiertas ambas terminales mientras se utiliza AURALOVI.

## 7. Usuarios de demostración

La base de datos proporcionada para la evaluación contiene las siguientes cuentas:

| Rol | Correo electrónico | Contraseña |
|---|---|---|
| SUPER_ADMIN | victor@gmail.com | 123 |
| USUARIO | test@gmail.com | 123 |

**SUPER_ADMIN:** permite evaluar las funcionalidades administrativas globales.

**USUARIO:** permite comprobar las funcionalidades disponibles para un cliente común.

Estas credenciales corresponden exclusivamente al entorno académico de demostración. No deben reutilizarse en producción ni en servicios personales.

Las contraseñas de los usuarios se almacenan mediante hashes en la base de datos.

## 8. Arquitectura del sistema

AURALOVI utiliza una arquitectura por capas, siguiendo los principios de **Modelo–Vista–Controlador (MVC)** y separación de responsabilidades.

| Componente | Responsabilidad |
|---|---|
| Modelos | Representan las entidades y sus relaciones |
| Vista | Interfaz de usuario desarrollada con React |
| Controladores | Reciben y procesan las solicitudes HTTP |
| Servicios | Implementan las reglas de negocio |
| Repositorios | Gestionan el acceso a los datos |
| Schemas | Validan los datos de entrada y salida |

**Flujo general de una operación:**

```text
Usuario
   ↓
React (Vista)
   ↓
FastAPI (Controller)
   ↓
Service
   ↓
Repository
   ↓
PostgreSQL
```

Esta organización facilita el mantenimiento, las pruebas y la evolución del sistema.

## 9. Patrones de diseño implementados

### 9.1. Singleton

**Ubicación:** `backend/core/config.py`

Se utiliza para centralizar la configuración de la aplicación mediante una única instancia por proceso.

Permite acceder de forma consistente a parámetros como:

- URL de conexión a PostgreSQL.
- Clave utilizada para firmar tokens JWT.
- Algoritmo de autenticación.
- Tiempo de expiración de los tokens.

La implementación utiliza un mecanismo de bloqueo para controlar la creación de la instancia.

### 9.2. Strategy

**Ubicación:** `backend/strategies/`

Este patrón permite definir diferentes algoritmos para calcular el importe total de un pedido según su modalidad de entrega.

**Estrategias implementadas:**

| Estrategia | Comportamiento |
|---|---|
| RetiroStrategy | Calcula el total sin recargo de entrega |
| DeliveryStrategy | Agrega el costo de delivery al total de productos |

Ambas estrategias implementan una interfaz común definida mediante una clase abstracta.

El servicio `PedidoService`, ubicado en `backend/services/pedido_service.py`, selecciona la estrategia correspondiente.

Esto permite modificar o incorporar nuevas modalidades de entrega sin duplicar la lógica principal de pedidos.

### 9.3. Relaciones entre clases

Los modelos utilizan SQLAlchemy para representar entidades y relaciones mediante claves foráneas y propiedades ORM.

Entre las relaciones del sistema se encuentran:

- Un usuario puede realizar varios pedidos.
- Un comercio puede recibir varios pedidos.
- Un pedido contiene uno o más ítems.
- Cada ítem hace referencia a un producto.

La relación entre `Pedido` y `PedidoItem` representa la composición de un pedido mediante sus elementos.

## 10. Pruebas automatizadas

El proyecto incluye pruebas automatizadas utilizando **pytest**.

Desde la carpeta `backend`, con el entorno virtual activado, ejecutar:

```powershell
python -m pytest tests/ -v
```

Las pruebas realizadas incluyen:

- Validación de productos.
- Rechazo de precios inválidos.
- Rechazo de stock negativo.
- Generación y validación de tokens JWT.
- Rechazo de tokens inválidos.

**Último resultado registrado:** 7 pruebas aprobadas.

También se verificaron manualmente los cálculos de las estrategias de retiro y delivery.

## 11. Guía rápida de evaluación

Una vez iniciados el backend y el frontend:

1. Abrir http://localhost:5173.
2. Iniciar sesión con la cuenta `SUPER_ADMIN`.
3. Explorar las funcionalidades administrativas y el panel de estadísticas.
4. Cerrar sesión.
5. Iniciar sesión con la cuenta `USUARIO`.
6. Consultar comercios y productos.
7. Realizar un pedido y consultar su estado.
8. Revisar los patrones Singleton y Strategy en el código fuente.
9. Ejecutar las pruebas automatizadas.

La documentación de los endpoints está disponible en:

http://127.0.0.1:8000/docs

## 12. Estado del proyecto

**En desarrollo.**

AURALOVI continúa evolucionando mediante la incorporación de funcionalidades, mejoras de experiencia de usuario, pruebas y documentación.

La versión presentada para el Trabajo Parcial 2 permite demostrar las funcionalidades desarrolladas, la conexión con PostgreSQL y la aplicación de patrones de diseño.

El objetivo a largo plazo es convertir AURALOVI en una plataforma que facilite la actividad comercial y los servicios comunitarios.

## 13. Ejecución con Docker Compose

AURALOVI permite ejecutar el frontend, el backend y PostgreSQL mediante Docker Compose.

### Requisitos

- Git.
- Docker Desktop con Docker Compose.

### Configurar las variables de entorno

Desde la raíz del proyecto, crear el archivo `.env`:

```powershell
Copy-Item .env.example .env
```

Completar las variables de entorno con los valores correspondientes al entorno local.

El archivo `.env` contiene información privada y no debe subirse al repositorio.

Si PostgreSQL ya fue inicializado, modificar sus credenciales en `.env` no actualiza automáticamente las credenciales almacenadas en la base de datos.


### Iniciar la aplicación

Desde la raíz del proyecto:

```powershell
docker compose up -d --build
```

### Inicializar la base de datos

```powershell
docker compose exec backend python -m alembic upgrade head
```

### Acceder a AURALOVI

| Servicio | URL |
|---|---|
| Aplicación | http://localhost:8080 |
| Backend | http://localhost:8001 |
| Swagger | http://localhost:8001/docs |
| Health check | http://localhost:8080/api/health |

### Verificar los contenedores

```powershell
docker compose ps
```

### Consultar los registros

```powershell
docker compose logs -f
```

### Detener la aplicación

```powershell
docker compose down
```

Los datos de PostgreSQL se conservan mediante el volumen `postgres_data`.

No utilizar `docker compose down -v` si se desea conservar la información almacenada.

### Arquitectura Docker

- Frontend: React, TypeScript y Nginx.
- Backend: Python y FastAPI.
- Base de datos: PostgreSQL.
- Comunicación interna mediante Docker Compose.
- Proxy inverso Nginx para las solicitudes `/api`.

La base de datos Docker es independiente de la instalación local de PostgreSQL.

Las cuentas de demostración no se importan automáticamente.

**Importante:** esta configuración está destinada al desarrollo local. Las credenciales de producción deben configurarse de manera segura e independiente.

---

## 14. Autor

**Víctor Montejo**

Estudiante avanzado de Analista en Sistemas.

**Perfil de GitHub:** [@Mxguelito](https://github.com/Mxguelito)

**Repositorio del proyecto:** [AURALOVI Platform](https://github.com/Mxguelito/Miniloop-Platform)

---

**AURALOVI — Tu barrio, más cerca.**

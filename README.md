# MiniLoop

### Tu barrio, más cerca.

**MiniLoop** es una plataforma digital en desarrollo que busca conectar a los vecinos con los comercios, repartidores y servicios de su comunidad.

El proyecto se desarrolla como parte de la formación en la carrera de **Analista en Sistemas**, aplicando conocimientos de desarrollo web, bases de datos, programación orientada a objetos y arquitectura de software.

Esta versión también se presenta para el **Trabajo Parcial 2 de Diseño de Sistemas**, con el objetivo de demostrar el funcionamiento de la aplicación y la implementación de patrones de diseño.

## 1. Objetivo

Construir una solución que facilite las compras, los pedidos y la interacción entre los distintos participantes de una comunidad, priorizando la simplicidad y la facilidad de uso.

## 2. Funcionalidades

- **Autenticación:** registro, inicio de sesión y gestión del perfil de usuario.
- **Comercios:** creación y administración de comercios.
- **Productos:** publicación y gestión de productos.
- **Pedidos:** creación, seguimiento y administración de pedidos.
- **Delivery:** gestión de entregas y confirmación mediante código.
- **Consorcios:** creación de consorcios y generación de invitaciones para nuevos integrantes.

El acceso a determinadas funcionalidades depende del rol y los permisos del usuario.

## 3. Tecnologías utilizadas

| Frontend | Backend | Base de datos |
|---|---|---|
| React | Python | PostgreSQL |
| TypeScript | FastAPI | SQLAlchemy |
| Vite | Pydantic | Alembic |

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
├── miniloop_tp2.sql
└── README.md
```

## 5. Requisitos para ejecutar el sistema

Tener instalados:

- Python y pip.
- Node.js y npm.
- PostgreSQL.
- pgAdmin 4 (recomendado).

Las instrucciones siguientes están orientadas a Windows y PowerShell.

## 6. Instalación y configuración

### Paso 1. Preparar la base de datos

La entrega incluye el archivo `miniloop_tp2.sql`, que contiene las tablas y los datos utilizados para las pruebas.

1. Abrir **pgAdmin 4**.
2. Crear una base de datos vacía llamada `fullstack_training`.
3. Seleccionar esa base de datos.
4. Abrir **Query Tool**.
5. Cargar el archivo `miniloop_tp2.sql`.
6. Ejecutar el script completo.
7. Verificar que se hayan creado las tablas y cargado los registros.

**Importante:** realizar la importación en una base nueva y vacía para evitar conflictos con tablas existentes.

### Paso 2. Configurar el backend

Abrir una terminal en la carpeta `backend`.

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

Crear el archivo `.env` dentro de `backend`, tomando como referencia `.env.example`.

Configurar las variables `DATABASE_URL` y `SECRET_KEY` con los valores correspondientes al entorno local.

Ejemplo orientativo:

```env
DATABASE_URL=postgresql+psycopg://postgres:TU_CONTRASENA@localhost:5432/fullstack_training
SECRET_KEY=clave_local_para_demostracion
```

El controlador indicado en `DATABASE_URL` debe coincidir con el instalado en el entorno Python.

Iniciar el servidor:

```powershell
python -m uvicorn main:app --reload
```

**Backend:** http://127.0.0.1:8000

**Documentación interactiva de la API:** http://127.0.0.1:8000/docs

### Paso 3. Iniciar el frontend

Abrir una segunda terminal en la carpeta `frontend`.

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

Mantener abiertas ambas terminales mientras se utiliza la aplicación.

## 7. Usuarios de demostración

La base de datos incluida contiene usuarios de prueba para facilitar la evaluación.

---(rol)SUPER_ADMIN  (correo)victor@gmail.com  (password)123
---(rol)USUARIO  (correo)test@gmail.com  (password)123

**SUPER_ADMIN:** permite evaluar las funcionalidades administrativas globales.

**USUARIO:** permite comprobar las funcionalidades disponibles para un cliente común.

Estas credenciales son exclusivamente para el entorno académico de demostración. No deben utilizarse en producción.

**Nota:** las contraseñas se almacenan mediante hashes en la base de datos, no como texto plano.

## 8. Arquitectura del sistema

MiniLoop utiliza una arquitectura por capas, con separación de responsabilidades, siguiendo los principios de **Modelo–Vista–Controlador (MVC)**.

| Componente | Responsabilidad |
|---|---|
| Modelos | Representan las entidades y sus relaciones |
| Vista | Interfaz de usuario desarrollada con React |
| Controladores | Reciben las solicitudes HTTP |
| Servicios | Implementan las reglas de negocio |
| Repositorios | Realizan operaciones sobre la base de datos |
| Schemas | Validan los datos de entrada y salida |

Ejemplo del flujo de una operación:

**Usuario → React → Controller → Service → Repository → PostgreSQL**

Esta organización permite mantener el código ordenado y separar la interfaz, la lógica de negocio y el acceso a los datos.

## 9. Patrones de diseño implementados

### Singleton

**Ubicación:** `backend/core/config.py`

Se utiliza para centralizar la configuración de la aplicación y mantener una única instancia de configuración por proceso.

Esto permite acceder de manera consistente a los parámetros utilizados por el sistema, como la configuración de la base de datos y la seguridad JWT.

### Strategy

**Ubicación:** `backend/strategies/`

Se utiliza para definir diferentes formas de calcular el total de un pedido según el tipo de entrega.

Las estrategias implementadas son:

- **RetiroStrategy:** calcula el total de los productos sin costo adicional de entrega.
- **DeliveryStrategy:** agrega el costo de delivery al total de los productos.

Ambas implementan una interfaz común definida mediante una clase abstracta.

El servicio de pedidos utiliza la estrategia correspondiente según la modalidad seleccionada.

Este patrón permite cambiar el algoritmo de cálculo sin duplicar la lógica de los pedidos.

### Relaciones entre clases

Los modelos del sistema utilizan SQLAlchemy para representar entidades y relaciones mediante claves foráneas y propiedades ORM.

Entre las relaciones implementadas se encuentran:

- Un usuario puede realizar varios pedidos.
- Un comercio puede recibir varios pedidos.
- Un pedido contiene uno o más ítems.
- Cada ítem hace referencia a un producto.

La relación entre **Pedido** y **PedidoItem** utiliza eliminación en cascada de ítems huérfanos, representando una relación de composición en el dominio.

## 10. Pruebas automatizadas

El proyecto incluye pruebas automatizadas con **pytest**.

Para ejecutarlas, abrir una terminal en `backend`, con el entorno virtual activado:

```powershell
python -m pytest tests/ -v
```

Entre las verificaciones realizadas se encuentran:

- Validación de productos.
- Rechazo de precios inválidos.
- Rechazo de stock negativo.
- Validación de tokens JWT.
- Rechazo de tokens inválidos.

Durante el desarrollo se ejecutaron **7 pruebas, todas aprobadas**.

También se comprobaron los cálculos de las estrategias de retiro y delivery.

## 11. Guía rápida para el profesor

Una vez iniciados el backend y el frontend:

1. Abrir http://localhost:5173.
2. Iniciar sesión con la cuenta de administrador.
3. Explorar las funcionalidades administrativas disponibles.
4. Cerrar sesión.
5. Iniciar sesión con la cuenta de usuario común.
6. Consultar comercios y productos.
7. Realizar un pedido y consultar su estado.
8. Revisar el código de los patrones Singleton y Strategy.
9. Ejecutar las pruebas automatizadas desde la terminal.

La documentación de los endpoints también está disponible en http://127.0.0.1:8000/docs.

## 12. Estado del proyecto

**En desarrollo.**

MiniLoop continúa evolucionando mediante la incorporación de funcionalidades, mejoras de experiencia de usuario, pruebas y documentación.

La versión presentada para el Trabajo Parcial 2 permite demostrar las funcionalidades desarrolladas, la conexión con PostgreSQL y la aplicación de patrones de diseño.

## 13. Autor

**Víctor Montejo**

Estudiante avanzado de Analista en Sistemas.

GitHub: [@Mxguelito](https://github.com/Mxguelito)
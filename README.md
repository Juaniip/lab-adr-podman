# 🏢 TechCorp S.A. — Clase práctica Docker & Podman

> Administración de Sistemas de Información — UTN-FRLP 2026

Repositorio de la actividad práctica. La infraestructura corre en una sola máquina central (el docente). Los alumnos se conectan desde el browser y operan cada servicio como si fueran el equipo responsable.

---

## 📁 Estructura del repo

```
.
├── README.md          ← esta guía
└── web/
    ├── Dockerfile     ← imagen del dashboard con inyección de env vars
    ├── entrypoint.sh  ← script que reemplaza IPs al arrancar
    └── index.html     ← dashboard con placeholders __IP_DB__ etc.
```

---

## 🖥️ Arquitectura de la clase

```
Máquina del docente (servidor central)
├── webserver  → :8080  Dashboard TechCorp S.A.
├── database   → :5432  PostgreSQL
├── monitor    → :9000  Portainer
└── pod corpod → :8081  Nginx + Redis

Alumnos → browser → http://IP_DOCENTE:PUERTO
```

Los alumnos **no instalan nada** — solo necesitan el browser y estar en la misma red WiFi.

---

## ⚙️ Setup del servidor (docente)

### 1. Levantar todos los servicios

```bash
# Dashboard
podman build -t techcorp-web ./web
podman run -d --name webserver -p 8080:80 techcorp-web

# Base de datos
podman run -d --name database -e POSTGRES_PASSWORD=pass -v dbdata:/var/lib/postgresql -p 5432:5432 postgres:16

# Monitor
podman run -d --name monitor -p 9000:9000 --privileged portainer/portainer-ce

# Pod
podman pod create --name corpod -p 8081:80
podman run -d --pod corpod --name web nginx
podman run -d --pod corpod --name cache redis

# Verificar que todo corre
podman ps
```

### 2. Exponer los puertos a la red (solo si usás Windows/WSL2)

Correr en **PowerShell como administrador**, reemplazando `172.18.X.X` con la IP interna de WSL2 (`podman machine ssh "hostname -I"`):

```powershell
netsh interface portproxy add v4tov4 listenport=8080 listenaddress=0.0.0.0 connectport=8080 connectaddress=172.18.X.X
netsh interface portproxy add v4tov4 listenport=8081 listenaddress=0.0.0.0 connectport=8081 connectaddress=172.18.X.X
netsh interface portproxy add v4tov4 listenport=9000 listenaddress=0.0.0.0 connectport=9000 connectaddress=172.18.X.X
netsh interface portproxy add v4tov4 listenport=5432 listenaddress=0.0.0.0 connectport=5432 connectaddress=172.18.X.X
netsh advfirewall firewall add rule name="Podman labs" protocol=TCP dir=in localport=8080-9000 action=allow
```

En Linux/Mac no hace falta — los puertos son accesibles directamente.

### 3. Verificar desde otra máquina

Desde un celular o laptop en la misma WiFi:
```
http://IP_DOCENTE:8080
```

Si responde, la infraestructura está lista.

### 4. Escribir en el pizarrón

```
Dashboard:   http://IP_DOCENTE:8080
Monitor:     http://IP_DOCENTE:9000
Pod:         http://IP_DOCENTE:8081
```

### 5. Limpiar al terminar (solo Windows)

```powershell
netsh interface portproxy reset
netsh advfirewall firewall delete rule name="Podman labs"
```

---

## 👥 Roles de cada grupo

La infraestructura ya está desplegada. Cada grupo es el equipo responsable de su servicio.

---

### Grupo 01 — Web Team (Dashboard)

**Acceso:** `http://IP_DOCENTE:8080`

Su trabajo:
- Ver el estado de todos los servicios en el dashboard.
- Registrar empleados en el formulario y observar el log.
- Explicar al aula qué muestra cada card y cómo funciona el chequeo automático.

**Preguntas guía:** ¿Qué pasa si un servicio cae? ¿Cada cuánto se actualiza el dashboard?

---

### Grupo 02 — DB Team (PostgreSQL)

**Acceso:** solo por terminal desde la máquina del docente.

```bash
# Conectarse a la DB
podman exec -it database psql -U postgres

# Comandos útiles dentro de psql
\l                        -- listar bases de datos
\c postgres               -- conectarse a la DB
CREATE TABLE empleados (id SERIAL PRIMARY KEY, nombre TEXT, fecha TIMESTAMP DEFAULT NOW());
INSERT INTO empleados (nombre) VALUES ('Juan'), ('Ana'), ('Carlos');
SELECT * FROM empleados;
\q                        -- salir
```

Su trabajo:
- Crear la tabla `empleados` y cargar datos.
- Mostrar al aula que los datos persisten aunque el contenedor se reinicie (gracias al volumen).
- Demostrar: `podman stop database && podman start database` → los datos siguen.

**Preguntas guía:** ¿Qué es un volumen? ¿Qué pasaría sin él?

---

### Grupo 03 — Ops Team (Portainer)

**Acceso:** `http://IP_DOCENTE:9000`

Al entrar por primera vez: crear usuario admin → Get Started → local.

Su trabajo:
- Mostrar todos los contenedores corriendo en la vista de Portainer.
- Detener y reiniciar un contenedor desde la interfaz gráfica.
- Mostrar los logs de un contenedor desde Portainer.
- Comparar con `podman ps` en la terminal — misma info, distinta interfaz.

**Preguntas guía:** ¿Qué ventaja tiene una interfaz gráfica para ops? ¿Qué información extra da Portainer?

---

### Grupo 04 — Infra Team (Pod)

**Acceso:** `http://IP_DOCENTE:8081`

```bash
# Ver el pod y sus contenedores
podman pod ps
podman ps --pod

# Ver que nginx y redis comparten red
podman exec web curl localhost:6379  # nginx habla con redis internamente
```

Su trabajo:
- Explicar qué es un Pod y por qué los dos contenedores comparten red.
- Mostrar que Redis no está expuesto al exterior (solo el puerto 8081 del nginx).
- Conectar el concepto con Kubernetes: "esto es exactamente cómo K8s organiza los servicios".

**Preguntas guía:** ¿Por qué conviene que nginx y redis estén en el mismo Pod? ¿Qué sería un Pod en producción?

---

## 🔧 Comandos de diagnóstico (docente)

```bash
podman ps                    # todos los contenedores corriendo
podman ps -a                 # incluye los caídos
podman logs NOMBRE           # ver logs de un contenedor
podman restart NOMBRE        # reiniciar un contenedor
podman pod ps                # ver pods
podman stats                 # uso de CPU y memoria en tiempo real
```

**Reiniciar todo desde cero:**
```bash
podman pod rm -f corpod
podman rm -f webserver database monitor
podman volume rm dbdata
```

---

## 🌐 Tabla de servicios

| Grupo | Servicio | Puerto | Acceso |
|-------|----------|--------|--------|
| 01 | Dashboard (TechCorp S.A.) | 8080 | `http://IP_DOCENTE:8080` |
| 02 | PostgreSQL | 5432 | Terminal del docente |
| 03 | Portainer | 9000 | `http://IP_DOCENTE:9000` |
| 04 | Pod Nginx + Redis | 8081 | `http://IP_DOCENTE:8081` |

---

## 💡 Conceptos clave

| Concepto | Descripción |
|----------|-------------|
| **Daemonless** | Podman no necesita un proceso root corriendo en segundo plano, a diferencia de Docker |
| **Rootless** | Los contenedores corren con los permisos del usuario, no de root |
| **Pod** | Grupo de contenedores que comparten red y namespaces — mismo concepto que Kubernetes |
| **Volumen** | Mecanismo de persistencia — los datos sobreviven al contenedor |
| **OCI** | Estándar de imágenes — las imágenes de Docker funcionan igual en Podman |
| `alias docker=podman` | Los comandos son casi idénticos — este alias funciona en sistemas con solo Podman |

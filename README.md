# 🏢 TechCorp S.A. — Clase práctica Docker & Podman

> Administración de Sistemas de Información — UTN-FRLP 2025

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
# Dashboard — buildear la imagen
podman build -t techcorp-web ./web

# Levantar con las IPs del servidor para que el dashboard funcione desde otras máquinas
# Reemplazar IP_DEL_SERVIDOR con tu IP real en la red WiFi (ver paso 2)
podman run -d --name webserver -p 8080:80 \
  -e IP_DB=IP_DEL_SERVIDOR \
  -e IP_MONITOR=IP_DEL_SERVIDOR \
  -e IP_POD=IP_DEL_SERVIDOR \
  techcorp-web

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

Correr en **PowerShell como administrador**.

**Paso A — obtener la IP interna de la VM de Podman:**
```powershell
podman machine ssh "ip a show eth0 | grep 'inet '"
# Devuelve algo tipo: inet 172.30.99.XXX/20 ...
# Usar esa IP en el paso B
```

**Paso B — crear los proxies:**
```powershell
# Reemplazar 172.30.99.XXX con la IP del paso A
netsh interface portproxy add v4tov4 listenport=8080 listenaddress=0.0.0.0 connectport=8080 connectaddress=172.30.99.XXX
netsh interface portproxy add v4tov4 listenport=8081 listenaddress=0.0.0.0 connectport=8081 connectaddress=172.30.99.XXX
netsh interface portproxy add v4tov4 listenport=9000 listenaddress=0.0.0.0 connectport=9000 connectaddress=172.30.99.XXX
netsh interface portproxy add v4tov4 listenport=5432 listenaddress=0.0.0.0 connectport=5432 connectaddress=172.30.99.XXX
netsh advfirewall firewall add rule name="Podman labs" protocol=TCP dir=in localport=8080-9000 action=allow
```

**Paso C — verificar:**
```powershell
netsh interface portproxy show all
# Tiene que mostrar los 4 puertos apuntando a la IP de la VM
```

En Linux/Mac no hace falta ninguno de estos pasos — los puertos son accesibles directamente.

> **Nota:** La IP de la VM de Podman puede cambiar al reiniciar. Si algo deja de funcionar, repetir los pasos A y B.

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


---

## 🔐 Demos de rootless

Estas demos muestran en vivo que Podman corre sin root. Ejecutarlas desde la terminal del docente mientras se explica el concepto.

---

### Demo 1 — Ver con qué usuario corre el proceso

```bash
# Levantar un contenedor de prueba
podman run -d --name prueba nginx

# Ver el proceso en el sistema
ps aux | grep nginx
# → el proceso figura con TU usuario, no con root
```

Comparar con cómo se vería en Docker:
```bash
# En Docker el proceso figuraría como root
# ps aux | grep nginx → root  ...dockerd...
```

---

### Demo 2 — El puerto 80 requiere root (Podman no puede abrirlo)

```bash
podman run --rm -p 80:80 nginx
# → Error: rootlessport cannot expose privileged port 80

podman run --rm -p 8080:80 nginx
# → funciona sin problema
```

**Punto clave:** si Podman corriera como root, el puerto 80 abriría sin error. El rechazo prueba que opera con permisos de usuario normal.

---

### Demo 3 — El "root" dentro del contenedor no es root afuera

```bash
# Dentro del contenedor dice que es root...
podman run --rm alpine whoami
# → root

# ...pero el proceso en el host tiene tus permisos
podman run -d --name roottest alpine sleep 999
ps aux | grep sleep
# → figura con TU usuario, no con root del host

# Limpiar
podman rm -f roottest prueba
```

**Explicación:** Podman usa *user namespaces* de Linux. El UID 0 (root) dentro del contenedor está mapeado a tu UID sin privilegios en el host. Si el contenedor escapa, no tiene acceso root real al sistema.

---

### Demo 4 — Comparar UID dentro y fuera del contenedor

```bash
# Tu UID en el host
id
# → uid=1000(juani) gid=1000(juani)

# UID dentro del contenedor
podman run --rm alpine id
# → uid=0(root) gid=0(root)  ← dice root adentro

# Pero el proceso real en el host
podman run -d --name uidtest alpine sleep 999
cat /proc/$(pgrep -f "sleep 999")/status | grep "^Uid"
# → Uid: 1000  1000  1000  1000  ← tu UID real afuera

# Limpiar
podman rm -f uidtest
```

---

### Resumen visual

| | Dentro del contenedor | En el host |
|---|---|---|
| **Podman** | `uid=0 (root)` | `uid=1000 (tu usuario)` |
| **Docker** | `uid=0 (root)` | `uid=0 (root)` ⚠️ |

La diferencia es todo en términos de seguridad.

## 💡 Conceptos clave

| Concepto | Descripción |
|----------|-------------|
| **Daemonless** | Podman no necesita un proceso root corriendo en segundo plano, a diferencia de Docker |
| **Rootless** | Los contenedores corren con los permisos del usuario, no de root |
| **Pod** | Grupo de contenedores que comparten red y namespaces — mismo concepto que Kubernetes |
| **Volumen** | Mecanismo de persistencia — los datos sobreviven al contenedor |
| **OCI** | Estándar de imágenes — las imágenes de Docker funcionan igual en Podman |
| `alias docker=podman` | Los comandos son casi idénticos — este alias funciona en sistemas con solo Podman |

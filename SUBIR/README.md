# ✿ SalonGest Salon Manager v3

Sistema completo de gestión para salón de belleza.  
**MySQL · JWT Auth · Diseño Responsive · Reserva Pública sin login**

---

## 📁 Archivos del proyecto

```
salon-manager/
├── app.js                  ← Servidor Express (entry point)
├── db.js                   ← Conexión MySQL
├── middleware/
│   └── auth.js             ← JWT middleware
├── routes/
│   ├── auth.js             ← Login, /me, cambio de contraseña
│   ├── api.js              ← CRUD protegido (requiere token)
│   └── public.js           ← Endpoints públicos (sin auth)
├── public/
│   ├── index.html          ← Panel de administración (SPA)
│   ├── login.html          ← Página de login
│   └── booking.html        ← Reserva pública para clientes ✿
├── setup.sql               ← Schema + datos iniciales MySQL
├── .env.example            ← Variables de entorno
├── ecosystem.config.js     ← Configuración PM2 (Hostinger)
├── package.json
└── .nvmrc                  ← Node 20 LTS
```

---

## 🚀 Deploy en Hostinger Node.js Business

### Paso 1 — Crea la base de datos MySQL

1. **hPanel → Bases de datos → MySQL**
2. Crea una nueva base de datos y usuario
3. Anota: host, nombre BD, usuario y contraseña

### Paso 2 — Ejecuta el schema SQL

En **hPanel → phpMyAdmin** (o con MySQL Workbench via SSH):

```sql
-- Selecciona tu base de datos, luego ejecuta todo el contenido de:
setup.sql
```

Esto crea todas las tablas y datos de ejemplo incluyendo:
- **Usuario admin:** `admin` / contraseña: `Admin2024!`

### Paso 3 — Configura las variables de entorno

En **hPanel → Node.js → Environment Variables** agrega:

| Variable | Valor |
|---|---|
| `DB_HOST` | `localhost` (o el host de Hostinger) |
| `DB_PORT` | `3306` |
| `DB_USER` | Tu usuario MySQL |
| `DB_PASS` | Tu contraseña MySQL |
| `DB_NAME` | Tu nombre de base de datos |
| `JWT_SECRET` | Una cadena aleatoria larga (ej: genera en https://generate-secret.vercel.app/64) |
| `NODE_ENV` | `production` |

### Paso 4 — Sube los archivos

Sube **todo excepto** `node_modules/` y `.env` (las variables van en hPanel).

### Paso 5 — Configura la app en hPanel

1. **hPanel → Node.js → Setup**
2. **Application startup file:** `app.js`
3. **Node.js version:** `20.x`
4. Clic en **"Install dependencies"** (`npm install`)
5. Clic en **"Restart"**

✅ Tu app estará en `https://tu-dominio.com`

---

## 💻 Correr en local (desarrollo)

```bash
# 1. Copia y llena las variables
cp .env.example .env
# edita .env con tus datos MySQL locales

# 2. Ejecuta el schema en tu MySQL local
mysql -u root -p tu_base < setup.sql

# 3. Instala dependencias e inicia
npm install
node app.js
```

Abre:
- **Panel admin:** http://localhost:3000 → login: `admin` / `Admin2024!`
- **Reserva clientes:** http://localhost:3000/reservar

---

## 🌐 URLs del sistema

| URL | Descripción | Auth |
|---|---|---|
| `/` | Panel de administración | ✅ Requiere login |
| `/login` | Página de inicio de sesión | ❌ Pública |
| `/reservar` | Reserva de citas para clientes | ❌ Pública |
| `/booking` | Alias de /reservar | ❌ Pública |
| `/api/*` | API protegida (JWT) | ✅ Bearer token |
| `/api/public/*` | API pública | ❌ Sin auth |
| `/health` | Health check (Hostinger) | ❌ Pública |

---

## 📱 Diseño Responsive

- ✅ Mobile-first (320px+)
- ✅ Sidebar colapsable en móvil con botón hamburguesa
- ✅ Grillas adaptativas (4 cols → 2 cols → 1 col)
- ✅ Modales full-width en pantallas pequeñas
- ✅ Tablas con scroll horizontal en móvil
- ✅ Página de reserva optimizada para WhatsApp sharing

---

## 🔐 Usuarios y Autenticación

- Autenticación con **JWT** (expira en 12 horas)
- Hash de contraseñas con **bcrypt** (12 rounds)
- Usuario inicial: `admin` / `Admin2024!` ← **Cámbiala desde Configuración**
- Cambio de contraseña desde el panel en **Configuración**

---

## 🗄️ Alternativa: Supabase (PostgreSQL gratuito)

Si prefieres Supabase en lugar de MySQL:

1. Crea proyecto en https://supabase.com (gratis)
2. Ve a **SQL Editor** y ejecuta `setup.sql` (adapta sintaxis si es necesario)
3. Instala el driver: `npm install pg`
4. Modifica `db.js` para usar la connection string de Supabase:
   ```
   DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres
   ```

---

## 📦 Módulos del sistema

| Módulo | Descripción |
|---|---|
| **Dashboard** | KPIs del día, citas pendientes, rendimiento por empleado |
| **Agenda del Día** | Vista calendario columnas por empleado, clic para crear citas |
| **Citas** | CRUD completo con filtros, estados, pago, fuente (admin/online) |
| **Personal** | Cards de empleados con stats de ganancias acumuladas |
| **Horarios** | Grilla semanal Lun–Sáb, clic para editar turno |
| **Servicios** | Catálogo con slider % empleado/negocio en tiempo real |
| **Caja** | Ingresos y egresos con balance. Auto-registro al pagar citas |
| **Gastos** | Registro por categoría y empleado |
| **Ganancias** | Reporte financiero por empleado y por servicio |
| **Reserva Online** | Flujo 4 pasos: servicio → profesional → horario → datos |
| **Configuración** | Cambio de contraseña + enlace de reserva para compartir |

---

## ⚙️ Tecnologías

| Tecnología | Uso |
|---|---|
| Node.js 20 + Express 4 | Servidor web |
| MySQL 8 / mysql2 | Base de datos |
| bcryptjs | Hash seguro de contraseñas |
| jsonwebtoken | Autenticación JWT |
| Helmet + Compression | Seguridad y rendimiento HTTP |
| HTML / CSS / JS puro | Frontend sin frameworks (carga instantánea) |

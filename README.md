# Turnos API

API REST para planificar los turnos de trabajo de los empleados de un negocio. Hecha con NestJS 12, Prisma y PostgreSQL.

- Un **ADMIN** gestiona empleados y les asigna turnos.
- Un **EMPLOYEE** inicia sesión y consulta sus propios turnos.
- Un empleado nunca puede tener dos turnos que se solapen.

## Stack

- NestJS 12 con `@nestjs/authentication` (JWT) y `@nestjs/authorization` (políticas por rol)
- Prisma 6 + PostgreSQL 17
- Zod para validar las peticiones
- Swagger en `/docs`
- Jest + Supertest

## Decisión técnica: solapamiento de turnos

Comprobar el solapamiento en el código (consultar y luego insertar) falla cuando llegan dos peticiones a la vez: las dos consultan, ninguna ve a la otra y ambas insertan. Por eso la regla vive en la base de datos, con una *exclusion constraint* de PostgreSQL:

```sql
ALTER TABLE "Shift"
  ADD CONSTRAINT "Shift_no_overlap"
  EXCLUDE USING gist ("employeeId" WITH =, tstzrange("startsAt", "endsAt") WITH &&);
```

Los rangos son `[inicio, fin)`, así que un turno puede empezar justo cuando termina el anterior. La API traduce la violación a un `409 Conflict`. Hay un test e2e que lanza dos turnos solapados en paralelo y comprueba que solo se guarda uno.

Prisma no puede modelar esta restricción, por eso está escrita a mano en la migración `shift_constraints`, junto a un `CHECK` que exige `endsAt > startsAt`.

## Puesta en marcha

Requisitos: Node.js 22.18+ y Docker.

```bash
npm install
cp .env.example .env        # completa JWT_SECRET y las contraseñas
docker compose up -d
npx prisma migrate deploy
npx prisma db seed          # crea el admin de ADMIN_EMAIL / ADMIN_PASSWORD
npm run start:dev
```

La API queda en `http://localhost:3000` y la documentación interactiva en `http://localhost:3000/docs`.

## Endpoints

| Método | Ruta | Rol | Descripción |
| --- | --- | --- | --- |
| POST | `/auth/login` | público | Devuelve un `accessToken` (JWT, 1 h) |
| GET | `/auth/me` | cualquiera | Usuario actual |
| POST | `/employees` | ADMIN | Crea un empleado, opcionalmente con cuenta (`account`) |
| GET | `/employees` | ADMIN | Lista empleados |
| GET | `/employees/:id` | ADMIN | Detalle |
| PATCH | `/employees/:id` | ADMIN | Edita datos o `active` |
| DELETE | `/employees/:id` | ADMIN | Borra el empleado, su cuenta y sus turnos |
| POST | `/shifts` | ADMIN | Asigna un turno |
| GET | `/shifts?employeeId=&from=&to=` | ADMIN | Turnos filtrados por empleado y rango |
| GET | `/shifts/:id` | ADMIN | Detalle |
| PUT | `/shifts/:id` | ADMIN | Reprograma un turno |
| DELETE | `/shifts/:id` | ADMIN | Elimina un turno |
| GET | `/shifts/me?from=&to=` | EMPLOYEE | Turnos propios |

Las fechas van en ISO 8601 con zona horaria (`2027-01-01T08:00:00-03:00`). El filtro `from`/`to` devuelve los turnos que se cruzan con ese rango.

Ejemplo:

```bash
curl -X POST localhost:3000/auth/login -H 'content-type: application/json' \
  -d '{"email":"admin@turnos.local","password":"..."}'

curl -X POST localhost:3000/shifts -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{"employeeId":1,"startsAt":"2027-01-01T08:00:00Z","endsAt":"2027-01-01T12:00:00Z"}'
```

### Reglas

- `401` sin token o con token inválido; `403` si el rol no alcanza.
- El rol se lee de la base en cada petición: si se borra un usuario o cambia su rol, su token deja de valer al momento.
- Login con email o contraseña incorrectos responde igual en ambos casos, para no revelar qué emails existen.
- Un empleado inactivo no puede iniciar sesi�n y su token deja de valer. Tampoco se le asignan turnos (`409`).

## Tests

```bash
npm test            # unitarios
npm run test:e2e    # e2e, contra la base turnos_test
```

Los e2e usan una base `turnos_test` en el mismo Postgres (se crea y migra sola) porque vacían las tablas. Se puede apuntar a otra con `TEST_DATABASE_URL`.

## Estructura

```
src/
  auth/        login, JWT y política de roles
  employees/   CRUD de empleados
  shifts/      turnos y regla de solapamiento
  prisma/      PrismaService y filtro que traduce errores de Prisma a HTTP
prisma/
  schema.prisma
  migrations/
  seed.mts     admin inicial
```

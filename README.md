# ChallengeAlkemy — Live Auction API (MVP)

La documentación interactiva de endpoints está en Swagger: `http://localhost:3000/api/docs`, recomiendo tambien utilizar el comando `npx prisma studio` para levantar de forma local una vista de la base de datos y de ese modo poder ver como impacta el flujo en las distintas colecciones generadas.

---

## Cómo correrlo

**Requisitos:** Node.js 20+, Docker y Docker Compose.

```bash
cp .env.example .env
docker compose up -d
npm install
npm run db:setup
npm run start:dev
```

| Recurso   | URL                            |
| --------- | ------------------------------ |
| API       | http://localhost:3000          |
| Swagger   | http://localhost:3000/api/docs |
| WebSocket | namespace `/auctions`          |

**Usuarios de prueba** (password: `password123`):

| Rol    | Email                       |
| ------ | --------------------------- |
| ADMIN  | admin@challengealkemy.com   |
| BIDDER | bidder1@challengealkemy.com |
| BIDDER | bidder2@challengealkemy.com |

El seed crea dos subastas de demo (_Vintage Camera_ en `ACTIVE` y _Signed Football Jersey_ en `DRAFT`), sin pujas ni notificaciones previas.

## Qué construí y por qué

Construí un MVP de subastas con roles diferenciados, pujas concurrentes, ciclo de vida automático de subastas, notificaciones, auditoría y actualizaciones en tiempo real. Esto permite que un administrador pueda generar una nueva subasta y que los usuarios normales puedan pujar con libertad. Cada

### Stack y persistencia

Elegí **NestJS + TypeScript + PostgreSQL + Prisma 7**.

- **NestJS** me da módulos por dominio, inyección de dependencias y una estructura que escala sin reescribir todo cuando crece el equipo.
- **PostgreSQL** porque el problema central es relacional y transaccional: pujas, estados, integridad referencial.
- **Prisma** por migraciones versionadas, tipado y velocidad de desarrollo en un MVP con deadline.

**Alternativas descartadas:**

- **MongoDB:** menos natural para transacciones fuertes y locks por fila en pujas concurrentes.
- **TypeORM / Sequelize:** viables, pero Prisma me resultó más directo para migraciones y tipos en este contexto.
- **Microservicios:** demasiado para un MVP; un monolito modular es más simple de correr, probar y entregar.

### Modelo de datos

Separé **pujas válidas** (`Bid`) de **eventos de auditoría** (`AuctionEvent`). Las pujas aceptadas viven en `Bid`; todo lo demás (rechazos, cambios de estado, cierres) queda trazado en `AuctionEvent` con `metadata` JSON.

Agregué **notificaciones** (`Notification`) desacopladas del flujo principal: hoy solo implementé el canal `BELL` (persistido en DB), pero el modelo ya distingue `SMS` y `EMAIL` para extender sin romper contratos.

![Diagrama ER](./docs/images/diagrama_relaciones.png)

### Arquitectura de código

Organicé el proyecto por dominio con el patrón **Controller → Service → Repository → Prisma**. Los repositories encapsulan el acceso a datos; los services concentran reglas de negocio, transacciones y efectos secundarios (WebSocket, notificaciones).

![Estructura de carpetas y capas del proyecto](./docs/images/Estructura_carpetas.png)

**Alternativa descartada:** meter Prisma directo en cada service. Funciona al principio, pero mezcla SQL/ORM con reglas de negocio y complica testear y evolucionar.

### Autenticación

Usé **JWT stateless** con roles `ADMIN` y `BIDDER`.

- El registro público solo crea `BIDDER` (evita que cualquiera se auto-asigne admin).
- Los admins entran por seed.
- Los endpoints sensibles usan guards de rol.

**Alternativas descartadas:**

- **Sesiones en servidor:** más control de revocación, pero más infraestructura para un MVP.
- **OAuth externo:** útil en producción, pero no aportaba al core del challenge.

### Comunicación en tiempo real

Implementé **WebSockets** (Socket.IO) en el namespace `/auctions` con dos eventos:

- `auction.updated` — nueva puja líder
- `auction.closed` — subasta finalizada

**Alternativa descartada:** solo polling HTTP. Para subastas "en vivo" el polling genera carga innecesaria y peor UX.

### Ciclo de vida automático

Un **scheduler** corre cada minuto y:

1. Activa subastas `DRAFT` cuyo `startsAt` ya pasó.
2. Cierra subastas `ACTIVE` cuyo `endsAt` ya pasó.

**Alternativa descartada:** depender solo de acción manual del admin. Esto es tosco y le quita automatizacion al flujo de

### Zona horaria

Las fechas se ingresan y devuelven en **Argentina (ART)**, pero se persisten en UTC (`timestamptz`). En un producto local esto evita confusiones del tipo "creé la subasta a las 18 y en DB aparece otra hora".

---

## Reglas de negocio

Estas reglas las definí yo y las implementé de forma explícita en los services:

| Regla                                                | Por qué existe                                                                             |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Solo `ADMIN` crea, inicia y cierra subastas          | El dueño de la plataforma controla qué entra al catálogo y cuándo se abre/cierra una venta |
| Solo `BIDDER` puede pujar                            | Separación clara de responsabilidades; el admin no compite en su propia subasta            |
| Solo subastas `ACTIVE` aceptan pujas                 | Evita pujas en borradores o subastas ya cerradas                                           |
| La puja debe ser mayor al `currentPrice`             | Regla mínima de subasta ascendente                                                         |
| No se puede pujar si `now >= endsAt`                 | La ventana temporal es parte del contrato de la subasta                                    |
| Cada puja válida actualiza precio, audita y notifica | El sistema debe ser consistente y observable: precio, historial y alerta al superado       |
| Al cerrar se asigna `winnerId` (si hubo pujas)       | El cierre debe dejar un resultado explícito, no inferirlo después                          |
| `AuctionEvent` registra todo lo relevante            | Necesito reconstruir qué pasó sin depender solo de logs de aplicación                      |

![Flujos de acción — pujas, ciclo de vida y notificaciones](./docs/images/Flujos_de_accion.png)

**Sobre concurrencia:** el endpoint de puja corre en transacción con `SELECT … FOR UPDATE` sobre la fila de la subasta. Prefiero lock pesimista antes que optimistic locking acá, porque el conflicto es frecuente (varios postores al mismo tiempo) y el costo de reintentar sería peor UX.

---

## Trade-offs y deuda técnica

### Qué hice rápido

- **JWT sin refresh ni revocación** — simple de integrar; suficiente para demo.
- **Scheduler por cron (1 min)** — fácil de razonar; no requiere Redis ni colas.
- **WebSocket broadcast global** — menos código; funciona para pocos clientes.
- **Notificaciones solo `BELL`** — el canal está modelado, pero SMS/Email quedaron como extensión futura.
- **Sin paginación** en listados — aceptable con pocos registros de demo.
- **Sin tests E2E de concurrencia** — el diseño los contempla, pero no los implementé por tiempo.

### Qué dejé afuera

- Pagos / escrow
- Anti-fraude (pujas falsas, shill bidding, rate limiting por IP)
- Cancelación de subastas en producción (`CANCELLED` está en el modelo pero no es un flujo central del MVP)
- Rooms de WebSocket por subasta
- Observabilidad (métricas, tracing, alertas)

### Qué me incomoda del resultado

1. **El scheduler tiene granularidad de 1 minuto** — una subasta puede cerrar hasta ~59s después de `endsAt`. Lo acepto en MVP, pero en producción me molesta.
2. **Broadcast global de WebSocket** — no escala ni aísla ruido entre subastas.
3. **Sin idempotencia en pujas** — un retry de red podría intentar duplicar lógica si el cliente no maneja bien los errores (hoy confío en que la transacción + validaciones lo contengan, pero no hay `Idempotency-Key`).
4. **Prisma 7 + NestJS** — funcionó, pero la configuración (`prisma.config.ts`, adapter, `moduleFormat: cjs`) sumó fricción que no aporta al dominio.
5. **Poca cobertura de tests** — el diseño es testeable (services + repositories), pero no lo validé con suites automáticas.

### Tiempo de desarrollo

- Entre planificacion, desarrollo y pruebas habran sido aproximadamente 6 o 7 horas

---

## Cómo escalaría a producción

### Concurrencia y consistencia

- Mantener **transacciones + lock pesimista** en pujas, pero agregar **idempotency keys** por request.
- Mover el cierre/activación a una **cola de jobs** (BullMQ / SQS) con semántica at-least-once y workers idempotentes.
- Evaluar **serialización por `auctionId`** en la cola para ordenar eventos por subasta.

### Volumen

- **Paginación** y filtros en listados.
- **Read replicas** para consultas (`GET /auctions`, historial de pujas).
- **Connection pooling** (PgBouncer) delante de Postgres.
- **Rooms de WebSocket** por subasta + Redis pub/sub para fan-out entre instancias de la API.

### Fraude y abuso

- Rate limiting por IP y por usuario en login, registro y pujas.
- Detección de patrones sospechosos (mismo usuario superándose, ráfagas de pujas, etc.).
- Validación de identidad antes de pujas de alto monto.
- Auditoría inmutable de eventos críticos (append-only, posiblemente en tabla separada o stream).

### Extensibilidad

- Notificaciones con adapters por canal (`BELL`, `SMS`, `EMAIL`) detrás de una interfaz común.
- `AuctionCloserPort` ya desacopla scheduler de auctions — seguiría ese patrón para integraciones (pagos, envíos, etc.).
- Event-driven interno: publicar `BidPlaced`, `AuctionClosed` a un bus para desacoplar notificaciones, analytics y WS.

---

## Uso de IA

Usé IA (Cursor y ChatGPT) como asistente de desarrollo, principalmente para:

- ChatGPT utilizado para planificacion de proyecto y ordenamiento de ideas en pos de iniciar el desarrollo con un rumbo claro
- Scaffolding inicial del proyecto NestJS y estructura modular
- Iterar sobre configuración de Prisma 7, Docker y problemas de compatibilidad (CJS/ESM, seed, timezone)
- Debugging de errores de ESLint, dependencias circulares y scheduler
- Revisar y ajustar vocabulario en este README para poder documentar con exito el desarrollo realizado
- Consultas puntuales de sintaxis y mejores prácticas

**Qué no delegué:** las reglas de negocio, el modelo de datos, las decisiones de concurrencia, la separación Bid/AuctionEvent, el diseño de notificaciones y los trade-offs. La IA aceleró implementación y documentación; las decisiones de arquitectura las fui tomando y ajustando yo en función del MVP.

---

## Referencia rápida

```bash
npm run start:dev      # desarrollo
npm run build          # compilar
npm run db:setup       # migrar + seed
npx prisma studio      # explorar la DB
```

Si el puerto 3000 está ocupado: `netstat -ano | findstr :3000` y `taskkill //PID <id> //F` (Windows).

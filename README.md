# Sistema de administración de rentas · Demo

Panel web para administrar un edificio de locales y oficinas en la Ciudad de México: cobranza de rentas, adeudos, gastos, contratos, mensajes con inquilinos y reportes para la dueña.

Lo desarrollé para un cliente real (Edificio Buenavista 124, Lindavista, CDMX). **Este repositorio es la versión demo: todos los inquilinos, rentas, pagos y personas son inventados.** La versión real corre en Cloudflare con base de datos SQL e inicio de sesión, y no es pública.

![Portada](capturas/portada.jpg)

## Qué hace

**Tres vistas, según quién entra:**

| Vista | Para qué sirve |
|---|---|
| **Dueña** | Versión sencilla para celular, con letra grande: % cobrado del mes, quién debe, ganancias (ingresos menos gastos) y notas para administración. |
| **Administración** | Anotar pagos con recibo y folio, confirmar transferencias con comprobante, recordatorios por WhatsApp, gastos, avisos, arreglos, contratos, paquetes e interesados en rentar. |
| **Inquilinos** | Saldo y próximo pago, avisar que ya pagaron (con foto del comprobante), avisos del edificio, reportar fallas y mensajes. |

Además, el administrador principal tiene:
- **Mi control:** quién debe y cuánto, pendientes propios, cuadre de efectivo.
- **Cambios:** bitácora de lo que hizo cada persona (pagos anotados, notas, correcciones), sacada de comparar cómo estaba cada dato antes y después.
- **Papelera:** lo borrado se puede recuperar durante 30 días.
- **"Ver como":** revisar el portal como lo ve la dueña o administración.

## Tecnología

- **Frontend:** HTML, CSS y JavaScript sin frameworks. Diseñado primero para celular.
- **Versión en producción** (no incluida aquí):
  - API en **Cloudflare Pages Functions** (`/api/estado`, `/api/guardar`, `/api/versiones`, `/api/cambios`, `/api/archivo`).
  - Base de datos **SQL en Cloudflare D1**, con tabla de bitácora de cambios (90 días).
  - Contratos en **Cloudflare R2** (almacenamiento privado).
  - Acceso por correo y rol con **Cloudflare Access**.
  - Si dos personas editan lo mismo al mismo tiempo, los cambios se juntan por id en lugar de sobrescribirse.
  - Migración de los datos reales desde Excel a SQL con un script en **Python**.
- **Esta demo:** el mismo frontend, pero los datos viven en el navegador (`localStorage`) y se generan solos con valores de ejemplo.

## Cómo probarla

Es una página estática. Ábrela con cualquier servidor local:

```bash
python3 -m http.server 8000
```

Luego entra a `http://localhost:8000` y elige una vista. El portal de inquilinos usa el PIN de demo **0000**.

## Capturas

| Dueña | Administración | Mi control | Cambios |
|---|---|---|---|
| ![](capturas/duena-inicio.jpg) | ![](capturas/administracion-pagos.jpg) | ![](capturas/mi-control.jpg) | ![](capturas/cambios.jpg) |

## Autor

**Santiago Bravo Rosales** · Estudiante de Ingeniería en Sistemas Computacionales (UNITEC)
[LinkedIn](https://www.linkedin.com/in/santiago-bravo-rosales)

Desarrollado con apoyo de herramientas de IA (Claude Code); el diseño de la solución, el trabajo con el cliente y las pruebas son míos.

# Decisiones de diseño

Registro de decisiones que afectan los cálculos o el alcance. Una decisión pendiente se resuelve en equipo (o con el profesor) antes de programar la parte afectada.

## Pendientes

### D-01. Método de conteo de días

El informe dice "días calendario" (fórmula 5), pero el enunciado exige meses de 30 días. Los casos de prueba del informe dan el mismo resultado con ambos métodos, pero difieren cuando intervienen meses de 31 días o febrero.

- **Propuesta:** conteo 30/360, coherente con el mes comercial de 30 días.
- **Afecta:** RN-09, RN-10, RN-13 y `determinarCiclo`.
- **Decide:** el equipo, confirmando con el profesor.

### D-02. Moneda

Cada cliente tiene una moneda de crédito, pero cada producto tiene un solo precio.

- **Propuesta:** la tienda define su moneda y sus clientes operan en esa moneda, sin conversión.
- **Afecta:** modelo de Tienda, Cliente y Producto.

### D-03. Generación del listado de pago

- **Propuesta:** generarlo bajo demanda. Al consultar un listado, si el corte ya pasó y no existe, el sistema lo calcula y lo guarda. Render gratuito suspende el servidor, así que una tarea programada no es confiable.
- **Afecta:** módulo de listados.

## Tomadas (desde el Hito 1)

| ID | Decisión | Motivo |
|---|---|---|
| D-04 | La capitalización por gracia total requiere pacto expreso al registrar al cliente. | Art. 1249 del Código Civil. |
| D-05 | La mora no se capitaliza ni se cobran penalidades adicionales. | Referencia de la Ley 31143. |
| D-06 | Una compra posterior al corte pasa al ciclo siguiente. | Enunciado, punto 5. |
| D-07 | Si el mes no tiene el día configurado, se usa el último día del mes. | Evitar fechas inválidas. |

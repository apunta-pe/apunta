---
name: Apunta
description: El cuaderno de fiados de tu negocio, con intereses calculados al día.
colors:
  carbon: "#2f2a6b"
  carbon-hondo: "#221e52"
  carbon-medio: "#4a4590"
  carbon-tinte: "#ecebf7"
  carbon-tinte-2: "#e0def2"
  sobre-carbon: "#e4e2f6"
  sobre-carbon-tenue: "#b3aee0"
  rojo: "#c8102e"
  rojo-hondo: "#a10c24"
  rojo-tinte: "#fcebee"
  fondo: "#f3f3f7"
  papel: "#ffffff"
  tinta: "#17171c"
  tinta-2: "#45425a"
  tinta-3: "#5f5c74"
  linea: "#dddbe9"
  linea-fuerte: "#b9b5cf"
typography:
  cifra-grande:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    letterSpacing: "-0.01em"
  boleta-titulo:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
  cifra-total:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  cifra:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "14.5px"
    fontWeight: 400
    fontFeature: "tnum"
  serie:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 700
    letterSpacing: "0.04em"
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 700
    letterSpacing: "0.04em"
rounded:
  papel: "6px"
  radio: "10px"
  pildora: "999px"
spacing:
  xs: "8px"
  sm: "14px"
  md: "22px"
  lg: "28px"
  xl: "44px"
components:
  button-primary:
    backgroundColor: "{colors.rojo}"
    textColor: "{colors.papel}"
    typography: "{typography.body}"
    rounded: "{rounded.radio}"
    padding: "0 22px"
    height: "46px"
  button-primary-hover:
    backgroundColor: "{colors.rojo-hondo}"
    textColor: "{colors.papel}"
  button-secondary:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.carbon}"
    rounded: "{rounded.radio}"
    padding: "0 22px"
    height: "46px"
  button-secondary-hover:
    backgroundColor: "{colors.carbon-tinte}"
    textColor: "{colors.carbon-hondo}"
  button-small:
    padding: "0 14px"
    height: "38px"
  input:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    typography: "{typography.body}"
    rounded: "{rounded.radio}"
    padding: "0 14px"
    height: "46px"
  input-disabled:
    backgroundColor: "{colors.fondo}"
    textColor: "{colors.tinta-3}"
  nav-sidebar:
    backgroundColor: "{colors.carbon}"
    textColor: "{colors.sobre-carbon}"
    width: "252px"
  nav-item:
    textColor: "{colors.sobre-carbon}"
    typography: "{typography.body}"
    rounded: "{rounded.radio}"
    padding: "0 22px"
    height: "46px"
  nav-item-active:
    backgroundColor: "{colors.fondo}"
    textColor: "{colors.carbon}"
  boleta:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.papel}"
    padding: "20px 22px 26px"
  panel:
    backgroundColor: "{colors.papel}"
    rounded: "{rounded.radio}"
    padding: "28px"
  insignia-vencido:
    backgroundColor: "{colors.rojo-tinte}"
    textColor: "{colors.rojo}"
    typography: "{typography.label}"
    rounded: "{rounded.papel}"
    padding: "3px 10px"
  insignia-pagado:
    backgroundColor: "{colors.carbon-tinte}"
    textColor: "{colors.carbon}"
    typography: "{typography.label}"
    rounded: "{rounded.papel}"
    padding: "3px 10px"
  table-header:
    backgroundColor: "{colors.carbon-tinte}"
    textColor: "{colors.carbon-hondo}"
    typography: "{typography.label}"
    padding: "14px 16px"
---

# Design System: Apunta

## Overview

**Creative North Star: "El talonario de boletas"**

Apunta trata cada cálculo del fiado como una hoja arrancada del talonario de la tienda: numerada en rojo, desglosada línea por línea y cerrada con el total en una cifra monoespaciada grande. La barra de navegación es papel carbón violeta; el resto del mundo es un fondo gris lila muy claro sobre el que se apoyan hojas de papel blanco. El comerciante cree en el número porque lo ve como en su talonario: concepto a la izquierda, monto a la derecha, separador punteado, total.

La densidad es baja y deliberada: una tarea por pantalla, áreas táctiles de 46 px como mínimo, cuerpo de 16 px y montos grandes donde importan (deuda, disponible, total a pagar). El sistema es plano en general; la única pieza con sombra es la boleta, que se lee como papel suelto encima del escritorio. El estado no se pinta como un semáforo: se estampa como un sello de goma girado sobre el desglose.

El sistema rechaza el panel SaaS gris con tarjetas de indicadores iguales: el resumen de lo por cobrar es una sola franja segmentada, no una fila de tarjetas idénticas, y las cuentas se muestran como boletas, no como "cards" genéricas.

**Key Characteristics:**
- Navegación en papel carbón violeta; contenido en papel blanco sobre fondo lila muy claro.
- Un solo acento, el rojo de numeración: acción principal, serie de la boleta y estado vencido.
- Dos voces tipográficas: Archivo para todo el texto, JetBrains Mono solo para cifras, series y fechas.
- La boleta es la firma: serie roja, separadores punteados, borde perforado abajo, total monoespaciado grande, sello girado.
- Plano por defecto; solo la boleta proyecta sombra.
- Ayuda en línea en cada campo, siempre a la vista como ícono junto a la etiqueta.

## Colors

Una paleta de dos tintas, violeta carbón y rojo de numeración, sobre papel blanco y un fondo neutro con un leve tinte lila.

### Primary
- **Carbón violeta** (carbon): la barra lateral (barra inferior en el celular), la cifra del crédito disponible, el bloque destacado de la franja resumen y de la grilla de datos, el borde y el texto del botón secundario, enlaces, sello PAGADO, barra de uso del crédito. Es el color de la estructura y de la confianza.
- **Carbón hondo** (carbon-hondo): hover de enlaces y del botón secundario, texto de los encabezados de tabla, fondo del globo de ayuda.
- **Carbón medio** (carbon-medio): anillo de foco del teclado, ícono de ayuda en reposo, insignia y sello PENDIENTE.
- **Tinte carbón** (carbon-tinte, carbon-tinte-2): encabezado y pie de tablas, hover del botón secundario, fondo de mensajes de éxito, insignia de pagado, halo de foco de los campos (carbon-tinte-2).
- **Sobre carbón** (sobre-carbon, sobre-carbon-tenue): texto e íconos sobre la superficie carbón; la variante tenue para etiquetas secundarias, la razón social bajo la marca y los íconos del menú en reposo.

### Secondary
- **Rojo de numeración** (rojo): el único acento. Botón primario ("Apuntar compra", "Cobrar"), número de serie de la boleta, ícono del ítem de menú activo, sello VENCIDO, líneas de mora, cifra de alerta de la franja resumen, barra de uso cuando pasa el 80 % del límite.
- **Rojo hondo** (rojo-hondo): hover del botón primario y texto de los mensajes de error y de las filas con mora.
- **Tinte rojo** (rojo-tinte): fondo de mensajes de error, filas de tabla con mora e insignia de vencido.

### Neutral
- **Fondo** (fondo): el escritorio sobre el que se apoya todo; también es el color de las perforaciones de la boleta y del ítem de menú activo, que "abre" la barra carbón hacia el contenido.
- **Papel** (papel): boletas, paneles, tablas, campos, franja resumen.
- **Tinta** (tinta): texto principal y montos.
- **Tinta 2** (tinta-2): notas, conceptos del desglose, texto de apoyo.
- **Tinta 3** (tinta-3): texto secundario, fecha del día, referencia de la boleta, hover de borde de campos.
- **Línea** (linea): bordes de paneles y tablas, separadores de filas.
- **Línea fuerte** (linea-fuerte): borde de campos, separadores punteados de la boleta, borde del estado vacío, barras de desplazamiento.

### Named Rules
**La regla del rojo de numeración.** El rojo solo significa dos cosas: "esta es la acción principal" o "esto está vencido / en mora" (más la serie de la boleta, que es su origen). Nunca se usa como decoración, para titulares ni para un segundo botón en la misma vista.

**La regla del carbón estructural.** Todo lo que es marco (navegación, bloque destacado, encabezados de tabla) es carbón o su tinte. No se introduce un tercer color de marca.

## Typography

**Display Font:** Archivo (con system-ui, sans-serif), autoalojada, variable 400–800.
**Body Font:** Archivo (con system-ui, sans-serif).
**Label/Mono Font:** JetBrains Mono (con ui-monospace, monospace), autoalojada, variable 400–800.

**Character:** Archivo es una grotesca robusta y compacta que aguanta pesos 800 en titulares sin perder legibilidad; JetBrains Mono da a los montos la regularidad de una máquina registradora, con cifras tabulares que alinean columnas.

### Hierarchy
- **Cifra grande** (JetBrains Mono 700, 44 px, 36 px en celular, interlineado 1,05): el crédito disponible del cliente. La cifra más grande del sistema.
- **Headline** (Archivo 800, 32 px, 26 px en celular, 1,1): título de cada pantalla. El inicio de sesión usa 30 px.
- **Cifra total** (JetBrains Mono 700, 30 px, 1,1): el total de la boleta. El bloque destacado de la franja resumen usa 28 px; las demás cifras del resumen y del dato destacado, 22 px; el total de la compra en curso, 24 px.
- **Title** (Archivo 700, 21 px): secciones dentro de una pantalla. h3 en 16 px / 700.
- **Título de boleta** (Archivo 700, 20 px, 1,2): nombre del cliente o concepto de la boleta.
- **Body** (Archivo 400, 16 px, 1,5): todo el texto corrido. Notas a 15 px en escritorio con máximo 72ch; en celular todo cuerpo sube a 16 px.
- **Cifra** (JetBrains Mono 400, 14,5 px, tabular): montos en tablas y en las líneas del desglose; los campos numéricos usan 15,5 px.
- **Serie** (JetBrains Mono 700, 13 px, +0,04em): el número de serie "N.º 001-000123" en rojo. La fecha del día bajo el título usa la misma voz monoespaciada en 12,5 px, mayúsculas y +0,06em, en tinta 3.
- **Label** (Archivo 700, 12,5 px, +0,04em, mayúsculas): encabezados de tabla. Las insignias usan 12 px / 800 / +0,06em; la etiqueta del total de la boleta, 13 px / 800 / +0,08em.

### Named Rules
**La regla de las dos voces.** Archivo para las palabras, JetBrains Mono para los números. Todo monto, tasa, serie o fecha de sistema va en monoespaciada con cifras tabulares; nunca se escribe un párrafo en mono.

**La regla de los 16 px.** En el celular ningún texto de lectura baja de 16 px; solo la serie y la fecha (14 px) quedan por debajo, y son cifras, no prosa.

## Layout

**Escritorio.** Una grilla de dos columnas: barra lateral carbón fija de 252 px (pegada arriba, a la altura de la ventana) y el contenido a la derecha con un ancho máximo de 1240 px y un margen de 34 px arriba y 44 px a los lados. Cada pantalla abre con su título a la izquierda y la acción principal a la derecha, alineados por la base.

**Ritmo.** Espaciado en una escala suelta de 8 / 14 / 22 / 28 / 44 px: 8 entre etiqueta y campo, 14 entre botones, 22 entre filas del formulario, 28 dentro de paneles y entre columnas, 44 de margen lateral. Las secciones (h2) se separan con 40 px arriba.

**Formularios.** Grilla de 12 columnas: un campo normal ocupa 3, uno doble 6 y uno completo la fila entera. Las acciones van alineadas a la derecha al pie.

**Boletas.** Grilla automática de columnas de al menos 290 px con 26 px vertical y 22 px horizontal entre hojas. La pantalla de compra usa una composición en dos columnas (1,25 : 0,75) con la boleta en la columna angosta, pegajosa al hacer scroll.

**Responsive.**
- Hasta 1100 px: el formulario pasa a 2 columnas, las composiciones de dos columnas y el bloque de crédito se apilan, y nada queda pegajoso.
- Hasta 860 px (celular): la barra lateral se vuelve un encabezado compacto con la marca y el botón de salir, y el menú baja a una barra inferior fija de cuatro ítems con ícono y texto corto (60 px de alto) más un "Más" que despliega el resto encima; respeta el área segura inferior. El contenido usa 16 px de margen lateral y deja 100 px abajo para la barra. Formularios en una columna, botones del encabezado a todo el ancho, paneles con 20 / 16 px de relleno, la franja resumen se parte en bloques del 45 % con el destacado a todo el ancho.
- Inicio de sesión: dos mitades (carbón con marca, lema y una boleta de ejemplo girada; papel con el formulario de 400 px); en el celular se apila y la boleta de ejemplo se oculta.

## Elevation & Depth

El sistema es plano: paneles, tablas, campos y la franja resumen se separan del fondo con un borde de 1 px en línea, no con sombra. La única pieza con profundidad es la boleta, que se apoya sobre el escritorio como papel suelto. La barra inferior del celular y el globo de ayuda proyectan una sombra violeta difusa porque flotan encima del contenido.

### Shadow Vocabulary
- **Sombra de papel** (`box-shadow: 0 1px 0 var(--linea), 0 12px 26px -18px rgb(34 30 82 / 0.45)`): solo la boleta. Un filo de 1 px y una sombra baja teñida de carbón.
- **Sombra de globo** (`box-shadow: 0 14px 30px -12px rgb(34 30 82 / 0.55)`): el globo de la ayuda en línea.
- **Sombra de barra inferior** (`box-shadow: 0 -10px 24px -14px rgb(34 30 82 / 0.6)`): la barra de menú fija del celular.

### Named Rules
**La regla de la hoja suelta.** Solo la boleta tiene sombra en reposo. Un panel, una tabla o una franja nunca la llevan; si algo necesita separarse, usa el borde de línea.

## Shapes

Esquinas suavemente redondeadas de 10 px (radio) para todo lo interactivo y todo contenedor: botones, campos, paneles, tablas, mensajes, ítems de menú. El papel de la boleta usa un radio más seco de 6 px solo arriba; abajo no tiene esquinas porque termina en un borde perforado (semicírculos de 6 px cada 14 px, recortados con el color de la superficie sobre la que está: fondo, papel o carbón). Las insignias y los códigos de fórmula usan 6 px. Los únicos círculos son el avatar y el ícono de ayuda; la barra de uso del crédito es una píldora (999 px).

Los bordes son finos (1 px) en contenedores y de 1,5 px en controles y en el botón secundario. Las líneas punteadas son parte del mundo: separadores de la boleta (1,5 px, línea fuerte), filas de la compra en curso y el borde del estado vacío. En la barra lateral el ítem activo solo redondea el lado derecho, como una pestaña que sale del carbón hacia el contenido.

## Components

### Buttons
Firmes y táctiles, con texto en negrita y nunca menos de 46 px de alto.
- **Shape:** esquinas de 10 px (radio), relleno horizontal de 22 px, ícono opcional con 8 px de separación.
- **Primary:** rojo de numeración con texto blanco, Archivo 700 16 px. Uno por vista: "Apuntar compra", "Cobrar", "Ingresar".
- **Hover / Focus:** el primario pasa a rojo hondo y el secundario a tinte carbón en 160 ms; al presionar baja 1 px; el foco de teclado es un anillo de 3 px en carbón medio separado 2 px. Deshabilitado: 55 % de opacidad y cursor no permitido.
- **Secondary:** papel con borde de 1,5 px y texto en carbón.
- **Chico:** 38 px de alto, 14 px de relleno, texto de 14 px (16 px en celular); se usa dentro de las boletas y las filas.
- **Acción enlace:** texto carbón 600 subrayado con línea fuerte que se oscurece al hover; para acciones de fila en tablas ("Ver", "Editar").
- **Botones de ícono** (salir, quitar línea): cuadrados de 46 px (40 px el de salir en escritorio) con borde; quitar se pone rojo al hover.

### Chips (insignias)
- **Style:** un sello pequeño: mayúsculas 800 de 12 px con tracking +0,06em, borde de 1,5 px del color del texto y esquinas de 6 px.
- **State:** pagado / activo en carbón sobre tinte carbón; pendiente en carbón medio sobre papel; vencido en rojo sobre tinte rojo; inactivo en tinta 3 sobre fondo.

### Cards / Containers
- **Corner Style:** 10 px (radio).
- **Background:** papel sobre el fondo.
- **Shadow Strategy:** ninguna (ver la regla de la hoja suelta).
- **Border:** 1 px en línea.
- **Internal Padding:** 28 px en escritorio, 20 / 16 px en celular.
- **Franja resumen:** un solo contenedor segmentado en celdas separadas por líneas verticales; la primera celda es carbón con la cifra en blanco de 28 px, una celda de alerta lleva la cifra en rojo.
- **Grilla de datos:** celdas de etiqueta pequeña y valor, unidas por bordes compartidos; la celda destacada es carbón con cifra monoespaciada de 22 px.
- **Estado vacío:** papel con borde punteado de 1,5 px, título de 18 px, texto en tinta 2 y una acción.

### Inputs / Fields
- **Style:** papel, borde de 1,5 px en línea fuerte, esquinas de 10 px, 46 px de alto, 14 px de relleno, 16 px de texto; los numéricos van en monoespaciada. Placeholder en un gris lila medio.
- **Etiqueta:** siempre visible encima, Archivo 600 15 px, con el ícono de ayuda (círculo de 26 px en carbón medio) alineado a la derecha.
- **Hover / Focus:** al hover el borde pasa a tinta 3; al foco el borde es carbón con un halo de 3 px en tinte carbón 2, en 160 ms.
- **Disabled:** fondo y texto en tinta 3.
- **Ayuda en línea:** al pasar el mouse o enfocar el ícono aparece un globo carbón hondo de 280 px (240 px en celular) con texto blanco de 14 px.
- **Mensajes:** bloques de 14 / 16 px de relleno y 10 px de radio, máximo 80ch: error en rojo hondo sobre tinte rojo, éxito en carbón hondo sobre tinte carbón, información en papel con borde carbón.
- **Carga:** tres barras grises de esqueleto (100 %, 70 %, 45 %) con un brillo que recorre en 1,2 s.

### Navigation
- **Escritorio:** barra lateral carbón de 252 px con la marca "Apunta" (Archivo 800, 28 px, blanco) y la razón social de la tienda debajo; ítems de 46 px con ícono de 20 px y texto de 16 px en sobre carbón. Hover: velo blanco al 8 % y texto blanco. Activo: fondo del escritorio, texto carbón 700 e ícono rojo; la pestaña abre la barra hacia el contenido. Abajo, la sesión con avatar circular, nombre, rol y botón de salir.
- **Celular:** encabezado carbón compacto (marca a 24 px y salir) y barra inferior fija con cuatro destinos de ícono de 24 px sobre texto corto de 13 px 600, más "Más" que despliega el resto en filas de texto largo.
- **Íconos:** trazos de Lucide a 2 px, siempre acompañados de texto visible.

### Tables
- **Contenedor:** papel con borde y 10 px de radio, desplazable en horizontal.
- **Encabezado y pie:** tinte carbón; encabezados en mayúsculas 700 de 12,5 px; el pie de totales en negrita con un borde superior de 1,5 px.
- **Filas:** 14 / 16 px de relleno, separadas por línea; montos alineados a la derecha en mono tabular; filas con mora en rojo hondo sobre tinte rojo.

### La boleta (componente firma)
Cada cálculo (listado por cobrar, compra simulada o registrada, boleta de ejemplo del inicio de sesión) se presenta como una hoja del talonario:
1. **Serie** en mono 700 roja ("N.º 001-000123" o "PRE-CUENTA") y, a la derecha, una referencia en tinta 3.
2. **Título** (nombre del cliente o concepto) en 20 px / 700 y subtítulo en tinta 3.
3. **Separador punteado**, luego el **desglose**: concepto a la izquierda en tinta 2, monto a la derecha en mono tabular; las líneas de mora van en rojo 600.
4. **Sello** opcional estampado al centro del desglose: VENCIDO en rojo, PAGADO en carbón, PENDIENTE en carbón medio con borde punteado; borde de 3 px, mayúsculas 800 con tracking +0,14em, girado −11°, mezclado con el papel (multiplicar) para no tapar las cifras.
5. **Separador punteado** y **total**: etiqueta en mayúsculas 800 de 13 px y cifra mono 700 de 30 px.
6. **Acciones** opcionales a todo el ancho, repartidas en partes iguales.
7. **Borde perforado** abajo, del color de la superficie de apoyo.

**Movimiento:** el sello cae con un estampado de 260 ms (de escala 1,35 y transparente a su lugar); una boleta recién emitida sale del talonario en 320 ms (desciende 14 px mientras se descubre de arriba abajo). Ambos usan la curva de salida rápida del sistema. Con movimiento reducido todo se vuelve instantáneo.

### Crédito disponible
El bloque de crédito del cliente: la etiqueta, la cifra grande en carbón, una barra de uso de 12 px en píldora (carbón; rojo desde el 80 % del límite, con transición de ancho de 400 ms) y una leyenda con usado y límite en mono, junto a una grilla de datos de la cuenta.

## Do's and Don'ts

### Do:
- **Do** presentar todo cálculo que el comerciante va a confirmar o cobrar como una boleta: serie roja, desglose, separadores punteados, total monoespaciado grande.
- **Do** escribir todo monto, tasa, serie y fecha de sistema en JetBrains Mono con cifras tabulares, alineado a la derecha en tablas y desgloses.
- **Do** mantener un solo botón primario rojo por vista y reservar el rojo para acción principal, serie, mora y vencido.
- **Do** expresar el estado como insignia sellada o sello girado (VENCIDO rojo, PAGADO carbón, PENDIENTE carbón medio punteado), con texto visible.
- **Do** acompañar cada campo de su etiqueta visible y su ícono de ayuda en línea.
- **Do** mantener controles de al menos 46 px de alto (38 px el botón chico) y cuerpo de 16 px en el celular.
- **Do** usar la curva de salida rápida `cubic-bezier(0.16, 1, 0.3, 1)` a 160 ms para cambios de estado y respetar el movimiento reducido.
- **Do** recortar el borde perforado de la boleta con el color real de la superficie sobre la que se apoya.

### Don't:
- **Don't** armar el panel SaaS gris con una fila de tarjetas de indicadores iguales; lo por cobrar va en una franja resumen segmentada y en la grilla de boletas.
- **Don't** usar el rojo para decorar, para titulares o para un segundo botón; tampoco introducir un tercer color de marca.
- **Don't** poner sombra en paneles, tablas o franjas; la sombra es de la boleta (y de lo que flota: barra inferior y globo de ayuda).
- **Don't** escribir prosa en monoespaciada ni montos en Archivo.
- **Don't** dejar íconos solos sin texto en la navegación ni en las acciones principales.
- **Don't** agregar antetítulos o "kickers" sobre los títulos de pantalla; la única línea pequeña es la fecha del día, que va debajo del título.

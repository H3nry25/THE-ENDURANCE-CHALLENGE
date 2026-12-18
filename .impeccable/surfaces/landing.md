# Surface brief — Landing de inscripción

## Scope & Visitor mode

- **Surface:** `frontend/src/pages/LandingPage.tsx` (y sus estáticos/estilos).
- **Visitor mode:** **Persuade**. El nadador decide y actúa en minutos desde su móvil. Debe ser capaz de:
  1. Entender el reto (100×100m / 50×100m, 10.000m / 5.000m).
  2. Ver qué incluye ($15 / $10 con camiseta, medalla, snacks, etc.).
  3. Llenar el formulario de una pantalla.
  4. Obtener su código de inscripción y abrir WhatsApp para coordinar el pago.

## Direction contract

### THESIS

La página rechaza el layout estándar de landing de IA (tres tarjetas flotantes sobre fondo casi negro con gradiente cyan y texto genérico). En su lugar, la página ES la piscina: un suelo de baldosas con líneas de carriles en profundidad, reflejos de agua vivos y tipografía de cronómetro olímpico.

### OWN-WORLD

- **Palette:** `Committed`. El azul de piscina saturado (`#0284c7` a `#06b6d4`) cubre el 60% de la superficie, contrastado con baldosas azul noche profundo (`#030712`) y marcas de carril en amarillo competición (`#eab308`) y rojo carril 1/8 (`#ef4444`).
- **Materials:** Patrón SVG de baldosas de piscina en la estructura, líneas de fondo de carril como divisores de formulario, estados de agua con ripple CSS.
- **Typography:** `Chakra Petch` (Google Fonts) para títulos de categoría deportiva y contadores de tiempo; `Inter` para cuerpo y etiquetas.
- **Components:** El formulario no flota dentro de una tarjeta separada — se lee como los registros del carril 1 y carril 2 de la piscina. Los botones de modalidad son boyas/bloques de salida interactivos.

### STORY

El nadador abre el enlace desde WhatsApp en su móvil. Siente inmediatamente la atmósfera de una piscina real de competencia: ve el reloj contando los días/horas hasta el cierre, comprende que es un reto serio de 10.000 m o 5.000 m, selecciona su modalidad como si se ubicara en el carril, completa sus datos y genera su ticket de WhatsApp al instante.

### FIRST VIEWPORT

- **Header minimalista:** "100×100 ENDURANCE — Edición Fin de Año" con estado de cierre.
- **Hero acuático:** Titular gigante "100×100 THE ENDURANCE CHALLENGE" en tipografía deportiva, con el indicador de metros (10.000 m) destacado.
- **Reloj de cronometraje:** Contador estilo pantalla LED de piscina con los días/horas/min/seg.
- **Formulario integrado:** Los campos del formulario como el registro oficial del atleta, con selector de modalidad en primer plano (100×100m vs 50×100m).
- **Acción principal:** Botón de "Confirmar Inscripción" en amarillo competición con texto negro en negrita, inconfundible.

### FORM

- **Form:** Pool deck tile.
- **Position:** Grounded candidate 1, raised with structural depth from Miura-fold and Riso misregister state interaction.
- **Seed reference:** seed:363e4cab1e0f396a

### FINISH

Unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

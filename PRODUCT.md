# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Nadadores amateurs/semi-competitivos de Guayaquil (Ecuador) que se inscriben a un reto de resistencia acuática de fin de año, y la comunidad del club que comparte el enlace en grupos de WhatsApp e Instagram. Vienen desde el móvil, por un link reenviado; llegan a decidir en minutos si se anotan.

## Product Purpose

Landing de una sola pantalla para inscribir participantes al **100×100 THE ENDURANCE CHALLENGE — El Reto de Resistencia Acuática (Edición Fin de Año 2026)**. Éxito = el nadador completa el formulario, recibe su código de inscripción y coordina el pago por WhatsApp con la organización. Es también la cara pública del evento ante la comunidad del club: debe verse como un evento real, serio y con identidad.

## Positioning

Un reto de resistencia medible en piscina (100 largos de 100 m, o 50 de 100 m como opción intermedia) con premio inmediato de pertenencia: camiseta oficial, medalla finisher para todos y trofeos por categoría, a precio accesible ($15 / $10 USD), con gestión humana directa por WhatsApp en vez de pasarela de pagos.

## Operating Context

- El enlace se reenvía por WhatsApp/Instagram; el primer contexto de uso es móvil, con datos limitados.
- El pago no pasa por la web: la inscripción queda `PENDIENTE` y se aprueba manualmente tras coordinar por WhatsApp (0981662925 / 0968343294, números del código actual).
- Panel de administración en `/admin` para el organizador (fuera de esta superficie).
- Cierre de inscripciones: 25 de diciembre de 2026 (23:59 -05:00), mostrado en contador.

## Capabilities and Constraints

- Modalidades reales y únicas: **100×100 m ($15)** y **50×100 m ($10)**; categorías **Hombres / Mujeres**; tallas de camiseta **XS–XL**.
- Beneficios confirmados (del código actual): camiseta oficial edición fin de año, hidratación, snacks, sorteos/activaciones, medalla finisher para todos, trofeos por categoría.
- El formulario registra: nombres y apellidos, cédula, teléfono, correo (opcional), modalidad, categoría, talla; exige aceptar declaración de condiciones físicas.
- Un mismo documento no puede inscribirse dos veces en la misma modalidad (regla de base de datos).
- Stack fijado: React 18 + Vite + TS + Tailwind 3, despliegue Docker/Caddy. Sin librerías de animación ni de UI añadidas hasta ahora.
- Fecha de realización del evento y sede/piscina: **no confirmadas** — no inventarlas; hoy solo existe la fecha de cierre de inscripciones.
- Cupos límite: no confirmado; no mostrar contador de cupos con cifras falsas.

## Brand Commitments

- Nombre del evento: "100×100 The Endurance Challenge", subtítulo "El Reto de Resistencia Acuática — Edición Fin de Año". Idioma: español (ecuatoriano neutro), tono directo y de comunidad deportiva.
- Sin logo, sin fotos y sin paleta de marca heredada: no hay assets propios (confirmado por el cliente). La identidad visual es decisión de diseño, no restricción previa.

## Evidence on Hand

- Copys y datos del evento en `frontend/src/pages/LandingPage.tsx` (precios, beneficios, WhatsApp, deadline).
- Estados y campos reales en `backend/src/db/schema.ts`.
- No existen: fotos del evento, logo, testimonios, lista de sponsors, cifras de ediciones anteriores, fecha/hora de la competencia ni sede. **No fabricar ninguno.**

## Product Principles

1. La conversación con WhatsApp es parte del producto: el código de inscripción y el enlace de pago son el clímax del flujo, no un detalle.
2. Cada cifra mostrada (precio, metros, fecha, teléfono) debe ser verificable en el código fuente del evento; nada de relleno inventado.
3. La página representa a un club real: se comparte entre conocidos, así que la calidad visual es reputación.
4. Móvil primero: la decisión ocurre en un teléfono, el formulario debe completarse ahí sin fricción.
5. El reto es el protagonista: la escala (10.000 m / 5.000 m) debe sentirse antes de leerse.

## Accessibility & Inclusion

Sin requisito formal declarado. Base: contraste AA en textos, controles táctiles ≥44 px en móvil, estados de foco visibles, `prefers-reduced-motion` respetado en animaciones.

---
name: motion-architect
description: Diseña, implementa y audita animaciones web con un criterio único (propósito, tokens, coreografía, accesibilidad y rendimiento). Úsala siempre que se pida animar, dar vida o movimiento a una página o componente, añadir transiciones, hover, scroll reveal, parallax, microinteracciones, entradas de hero, carga o modales, o cuando una animación se vea brusca, lenta, exagerada, "a IA" o vaya a tirones, aunque no se mencione la palabra "motion". También con "motion architect", "motion arquitect" o "motion design" para web. No es para editar vídeo ni reels.
---

# Motion Architect

Decide el movimiento como sistema antes de escribir CSS. Las animaciones elegidas una a una acaban con duraciones y curvas dispares, y con todo compitiendo por la atención.

Responde en el idioma del usuario.

## Flujo

1. **Lee la página.** Identifica stack, animaciones existentes, carácter de la marca y la acción principal (comprar, escribir, reservar). Reutiliza las curvas y clases que ya funcionen en vez de crear un segundo sistema.
2. **Escribe el plan de movimiento** (formato abajo). Si el usuario pidió implementar, muéstralo brevemente y sigue; si pidió propuesta o auditoría, para ahí y no toques el código.
3. **Implementa** con los tokens. Lee `references/recetas.md` para los patrones: reveal, hero, listas filtrables, tarjetas, modal y llamada a la acción.
4. **Verifica** con el auditor y mirando la página. Informa de lo comprobado y de lo que no se pudo comprobar.

## Plan de movimiento

Primero una frase con el carácter, ligada a la marca: «cálido y pausado, como pan que sube; nada rebota». Después:

| Elemento | Propósito | Disparador | Movimiento | Tokens | Con movimiento reducido |
|---|---|---|---|---|---|

Propósitos válidos:

- **Orientar:** de dónde sale algo o adónde va.
- **Responder:** confirmar una acción.
- **Jerarquizar:** qué mirar primero.
- **Expresar:** carácter de marca.

Si una fila no encaja en ninguno, elimínala. «Expresar» se reserva para **un solo momento protagonista por página**, porque dos se anulan. Lista también qué se queda quieto a propósito.

## Tokens

Punto de partida; ajústalo al carácter de la marca y úsalo en toda la página.

```css
:root {
  --motion-fast: 140ms;   /* hover, pulsación, foco */
  --motion-base: 240ms;   /* menús, filtros, cambios de estado */
  --motion-slow: 480ms;   /* entradas de contenido */
  --motion-hero: 800ms;   /* solo el momento protagonista */
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);   /* entra */
  --ease-in: cubic-bezier(0.55, 0, 1, 0.45);    /* sale */
  --ease-move: cubic-bezier(0.65, 0, 0.35, 1);  /* se desplaza en pantalla */
  --motion-distance: 16px;
  --motion-stagger: 60ms;
}
```

- **Las salidas duran un 60-70 % de la entrada:** el usuario ya decidió, no le hagas esperar.
- **Cuanto mayor el recorrido o la superficie, más duración.** Un botón a 500 ms parece roto; un panel a 100 ms, un parpadeo.
- **Escalonado de 5 o 6 elementos como máximo;** el resto entra junto. Con 20 tarjetas a 60 ms, la última tardaría más de un segundo.
- **Sin rebotes** salvo que la marca sea juguetona.

## Reglas

**El contenido es visible por defecto.** El estado oculto solo se aplica cuando JS confirma que puede revelarlo (`.js-motion .reveal`). Con `.reveal { opacity: 0 }` a secas, un error de script deja la página en blanco. Tampoco ocultes el titular ni la imagen principal del hero mientras carga el JS: retrasa lo primero que se ve.

**Movimiento reducido no es cero feedback.** En `prefers-reduced-motion: reduce`, elimina desplazamientos, escalas, parallax, bucles y scroll suave. Conserva cambios de color y fundidos breves. Cubre también lo que se mueva desde JS o canvas, porque el CSS no lo alcanza.

**Anima `transform` y `opacity`.** `width`, `height`, `top`, `left` y `margin` recalculan el layout en cada fotograma. Para una sombra, funde un pseudoelemento. Evita `transition: all`, que anima propiedades no previstas. `will-change` solo durante la animación.

**Nada en bucle junto a texto o a la acción principal.** Atrae la mirada para siempre y acaba ignorándose. Prefiere dos o tres repeticiones. Si algo arranca solo y dura más de 5 segundos, necesita un control para pausarlo (WCAG 2.2.2). No uses destellos de más de tres por segundo.

**El movimiento no bloquea.** Se puede pulsar, escribir y desplazar mientras dura. No secuestres el scroll. Los hover van dentro de `@media (hover: hover)`, y lo que revelan también debe aparecer con foco y en táctil.

**CSS primero.** Usa CSS, `IntersectionObserver` y Web Animations API. Añade una librería solo si el proyecto ya la tiene o si hace falta algo que lo anterior no resuelva, y explica por qué.

## Señales de movimiento genérico

Corrígelas aunque funcionen: el mismo fade-up en todas las secciones, todo escalando al pasar el ratón, brillos y flotación perpetua, contadores que suben sin motivo, parallax decorativo. La alternativa suele ser quitar movimiento y cuidar un único gesto propio de la marca.

## Verificación

```bash
node <carpeta-de-esta-skill>/scripts/audit_motion.cjs <archivo.html | URL> [--shots carpeta]
```

Requiere Playwright con Chromium. Abre la página con y sin JS, en móvil y con movimiento reducido. Sale con código 1 si hay errores.

- **ERROR:** corrígelo, o explica por qué es un falso positivo.
- **AVISO:** decide con criterio.
- **Recursos no cargados:** si falta el CSS (por ejemplo, un CDN bloqueado), la revisión visual no vale; dilo.

Con `--shots`, mira las capturas. El auditor no juzga el gusto ni mide fluidez, ni prueba clics, hover o modales: recorre esas interacciones aparte. Si no hay Playwright, revisa las reglas a mano y di que no se ejecutó.

## Entrega

Resume en pocas líneas el carácter elegido, qué se mueve y por qué, qué se quitó y el resultado de la verificación. En una auditoría, ordena los hallazgos por impacto en el usuario, con `archivo:línea` y la corrección propuesta.

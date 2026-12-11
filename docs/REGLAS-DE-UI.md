# Reglas de UI

## Layout
- Contenedor máximo: 1440 px.
- Margen desktop: clamp(24px, 5vw, 88px).
- Navegación lateral fija en desktop, compacta en móvil.
- Cada capítulo puede usar una escena de altura mínima `100svh`.
- Mantener el scroll nativo; no secuestrar el desplazamiento.

## Navegación
- Indicador lateral con capítulos y progreso.
- Estado activo en naranja.
- Navegación por anclas.
- Número de escena y progreso global discretos.
- En móvil: barra superior compacta y navegación horizontal desplazable.

## Componentes
### Botón primario
- Fondo grafito, texto blanco.
- Borde redondeado tipo cápsula.
- Acento naranja en foco/hover.
- Altura mínima 48 px.

### Tarjetas
- Fondo blanco o marfil ligeramente contrastado.
- Borde 1 px gris cálido.
- Radio 18–24 px.
- Sombra solo cuando aporte profundidad.

### Datos
- Número grande en Manrope.
- Etiqueta breve en Inter.
- Unidad y metadatos en IBM Plex Mono.

### Gráficas
- Fondo claro, retícula fina.
- Serie principal naranja.
- Puntos interactivos con foco visible.
- Mostrar etiquetas y valores; no depender solo del color.

## Imágenes inmersivas
- Usar imágenes horizontales de alta resolución.
- Aplicar `object-fit: cover`.
- Animar escala y posición de forma moderada.
- Añadir texto sobre paneles sólidos o gradientes suaves para mantener legibilidad.

## Modelos 3D
- El modelo debe explicar un fenómeno, no ser solo decoración.
- Permitir rotación con mouse/touch cuando sea útil.
- Mantener una alternativa estática para móvil o movimiento reducido.
- Pausar animación fuera de pantalla.

## Responsive
- Desktop: escenas en dos columnas y navegación lateral.
- Tablet: reducir márgenes y tamaño de titulares.
- Móvil: una columna, navegación compacta, gráficos desplazables y 3D simplificado.

## Accesibilidad
- Contraste suficiente.
- Foco de teclado visible.
- Texto alternativo para imágenes.
- Controles con etiquetas.
- Respetar `prefers-reduced-motion`.

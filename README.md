# Plataforma Asesoría Estadística

Sitio web estático, interactivo y responsive para el servicio de asesoría, análisis y clases de
estadística. Sin frameworks, sin dependencias y sin paso de compilación: se despliega tal cual.

## Estructura

```
.
├── index.html            # Página principal (una sola página con anclas)
├── 404.html              # Página de error
├── netlify.toml          # Configuración de Netlify (cabeceras, caché, redirecciones)
├── robots.txt
├── sitemap.xml
└── assets
    ├── css/styles.css    # Sistema de diseño completo (tema claro y oscuro)
    ├── js/main.js        # Toda la interactividad
    └── img/              # Imágenes optimizadas y favicon
```

## Qué incluye

- **Hero animado** con nube de puntos en `<canvas>` y curva normal interactiva:
  al mover el deslizador cambian el valor `z`, el p-valor y la decisión sobre H₀.
- **Tema claro / oscuro** con botón en el encabezado; recuerda la preferencia en `localStorage`
  y respeta la configuración del sistema la primera vez.
- **Servicios filtrables** por categoría (análisis, tesis, clases, data science).
- **Selector de software**: al elegir SPSS, R, Python, Stata, etc. se muestra qué se hace en cada uno
  y un botón de WhatsApp con el mensaje ya redactado.
- **Explorador de técnicas**: más de 90 técnicas con buscador (ignora tildes), filtros por categoría
  y resaltado de coincidencias. Cada técnica abre WhatsApp con la consulta prellenada.
- **Asistente "¿Qué prueba estadística necesito?"**: árbol de decisión que recomienda la prueba,
  el software y la alternativa no paramétrica.
- **Carrusel de casos**, línea de tiempo del proceso, acordeón de preguntas frecuentes.
- **Formulario de cotización** que arma el mensaje de WhatsApp y, en paralelo, guarda una copia
  en Netlify Forms.
- Barra de progreso de lectura, scrollspy en el menú, animaciones al hacer scroll, contadores,
  botón flotante de WhatsApp y menú móvil.
- Accesibilidad: enlace para saltar al contenido, foco visible, `aria-*` en los componentes
  interactivos y respeto a `prefers-reduced-motion`.
- SEO: metaetiquetas, Open Graph, `sitemap.xml`, `robots.txt` y datos estructurados
  `ProfessionalService` en JSON-LD.

## Despliegue en Netlify

### Opción A — conectando el repositorio (recomendada)

1. En Netlify: **Add new site → Import an existing project → GitHub**.
2. Selecciona este repositorio.
3. Configuración de build (ya viene en `netlify.toml`, no hay que tocar nada):
   - Build command: *(vacío)*
   - Publish directory: `.`
4. **Deploy site**.

### Opción B — arrastrar y soltar

Comprime el contenido de la carpeta (no la carpeta en sí) y suéltalo en
<https://app.netlify.com/drop>.

### Dominio propio

En **Site configuration → Domain management → Add a domain** agrega `trabajosdeestadistica.org`
y apunta los DNS a Netlify. Recuerda actualizar la etiqueta `<link rel="canonical">` y las
URLs de `og:url` y `sitemap.xml` si usas otro dominio.

### Formularios

El formulario de contacto usa **Netlify Forms** (`data-netlify="true"`). Las respuestas quedan en
**Forms** dentro del panel de Netlify. Para recibir avisos por correo:
*Forms → Settings → Form notifications → Add notification*.

## Cómo editar el contenido

Casi todo el contenido variable está en arreglos al inicio de cada bloque de `assets/js/main.js`:

| Qué quieres cambiar        | Dónde                                        |
|----------------------------|----------------------------------------------|
| Número de WhatsApp         | constante `WA` en `main.js` y los enlaces `wa.me` de `index.html` |
| Softwares y su descripción | arreglo `SOFTWARE`                            |
| Catálogo de técnicas       | arreglo `TECHNIQUES` y categorías en `CATS`   |
| Asistente de pruebas       | objeto `TREE`                                 |
| Casos del carrusel         | arreglo `CASES`                               |
| Preguntas frecuentes       | arreglo `FAQ`                                 |
| Cifras del hero            | atributos `data-target` en `index.html`       |
| Colores y tipografía       | variables `:root` en `assets/css/styles.css`  |

## Al editar el CSS o el JS: sube el `?v=`

`index.html` enlaza las hojas así:

```html
<link rel="stylesheet" href="/assets/css/styles.css?v=2">
<script src="/assets/js/main.js?v=2" defer></script>
```

Cada vez que edites `styles.css` o `main.js`, **sube ese número** (`?v=3`, `?v=4`…).
Como los archivos conservan el nombre, sin ese cambio algunos navegadores pueden
seguir usando la copia que ya tenían guardada y no verías la actualización.

Las imágenes de `assets/img/` sí llevan caché larga: si necesitas cambiar una,
súbela con otro nombre de archivo.

## Desarrollo local

No necesita instalación. Cualquier servidor estático sirve:

```bash
python3 -m http.server 8000
# luego abre http://localhost:8000
```

> Ábrelo con un servidor y no con `file://`, porque las rutas de `assets` son absolutas.

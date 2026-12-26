# Escáner de cartas de Yu-Gi-Oh!

[🇩🇪 Deutsch](README.md) · [🇬🇧 English](README.en.md) · [🇪🇸 Español](README.es.md) · [🇫🇷 Français](README.fr.md) · [🇯🇵 日本語](README.ja.md)

**🌍 Multilingual:** aplicación en alemán, inglés, español, francés y japonés.

Aplicación para Android: fotografía una carta de Yu-Gi-Oh!, deja que la reconozca, consulta su valor y guárdala en tu colección. El reconocimiento funciona en el móvil, sin servidor propio, sin cuenta y **sin clave de API**.

<p>
  <img src="docs/bilder/es/start.webp" width="190" alt="Pantalla de inicio">
  <img src="docs/bilder/es/ergebnis.webp" width="190" alt="Carta reconocida">
  <img src="docs/bilder/es/preise.webp" width="190" alt="Precios con fuente y fecha">
  <img src="docs/bilder/es/centering.webp" width="190" alt="Centrado con líneas móviles">
</p>

## Qué puede hacer la aplicación
- **Reconocer cartas:** nombre, set, número de carta e idioma a partir de una foto (alemán, inglés, francés, italiano, español, portugués y japonés). El catálogo conoce 14.752 cartas y 237.831 impresiones.
- **Preguntar en vez de adivinar:** tú eliges la rareza, la edición o la versión de Cardmarket cuando no están claras.
- **Mostrar precios:** Cardmarket (Europa) y TCGplayer (EE. UU.), siempre con fuente y fecha. Si falta un precio, la aplicación indica «no disponible».
- **Medir el centrado:** proporción de los bordes del anverso. Puedes mover las líneas tú mismo.
- **Colección:** guarda cartas con tu propia foto y ordénalas por valor, set o fecha de escaneo.
- **Elegir idioma:** la aplicación pregunta el idioma la primera vez que se abre; después puedes cambiarlo en los ajustes. Los nombres de las cartas y las rarezas usan los términos oficiales. Si no se conoce ninguno, aparece el nombre en inglés.
- **Vender:** un botón abre la carta o la búsqueda en Cardmarket. La oferta la creas allí tú mismo.

La aplicación no muestra precios PSA 10 porque no existe ninguna fuente gratuita. En su lugar, enlaza con ejemplares vendidos en eBay.

## Instalar
Necesitas un móvil con **Android 8 o posterior**, unos 136 MB para la descarga e Internet para los precios. No hay versión para iPhone.

1. Abre esta página en el móvil y [descarga **Yu-Gi-Oh-Scanner.apk**](https://github.com/gintomic2208/yugioh-karten-scanner/releases/latest/download/Yu-Gi-Oh-Scanner.apk).
2. Toca el archivo cuando se haya descargado.
3. Android pregunta si tu navegador puede instalar aplicaciones. Toca «Ajustes», permítelo para esta fuente y vuelve atrás.
4. Toca «Instalar» y después abre «Yu-Gi-Oh! Scanner».

¿Ya tienes la versión 1.0? Instala la nueva encima; tu colección se conserva.

Si Google Play Protect muestra un aviso, es porque la aplicación no viene de Play Store. Todo el código fuente está aquí para que lo revises.

## Usar
1. Pon la carta plana y sin funda sobre un **fondo de un solo color**.
2. Toca **Fotografiar carta**. Las cuatro esquinas deben verse en la foto. Con **Elegir foto** usas una imagen que ya tengas.
3. Comprueba el nombre y el número de carta. Elige la rareza, la edición y la versión si la aplicación lo pide.
4. Consulta los precios y el centrado y toca **Guardar en la colección**.

Las fotos y la colección solo se guardan en el móvil. Si desinstalas la aplicación, se pierden.

## Límites
- Se probó con 122 escaneos de cartas modificados por software para parecer fotos de móvil: en dos pasadas acertó entre 121 y 122 cartas y encontró entre 115 y 116 impresiones exactas sin preguntar. Los resultados inseguros se indican como tales. Todavía no hay una prueba amplia con fotos reales de móvil.
- Sobre un fondo irregular, el centrado suele fallar (borde correcto solo en 17 de 40 pruebas).
- Cardmarket da un único precio para todos los idiomas y ediciones. Una 1ª Edición puede valer bastante más.
- El centrado no predice una nota de PSA y la aplicación no valora el estado de tu carta.
- De momento no hay más versiones previstas. El catálogo de cartas es del 24/12/2026; la aplicación no reconoce los sets publicados después. Los precios se siguen actualizando mientras las fuentes estén disponibles.

## Compilar por tu cuenta (para desarrolladores)
Las instrucciones están escritas y probadas para Windows.

**Instalar una vez**
1. [Node.js](https://nodejs.org/) 24 o posterior y [Git](https://git-scm.com/downloads).
2. Solo para el APK: [JDK 21](https://learn.microsoft.com/java/openjdk/download#openjdk-21) y [Android Studio](https://developer.android.com/studio). En Android Studio, instala la plataforma Android SDK 37 en «SDK Manager».
3. Solo para el APK: define las variables de entorno `JAVA_HOME` (carpeta del JDK) y `ANDROID_HOME` (normalmente `%LOCALAPPDATA%\Android\Sdk`) y vuelve a abrir la terminal.

**Descargar e iniciar**

Usa una carpeta corta como `C:\apps`. Las herramientas de Android fallan con rutas muy largas.

```
git clone https://github.com/gintomic2208/yugioh-karten-scanner.git
cd yugioh-karten-scanner
npm ci
npm run setup
npm run dev
```

`npm run setup` descarga una sola vez los modelos de reconocimiento y el catálogo ya preparado (unos 220 MB en total) y comprueba sus sumas de verificación. Tras `npm run dev`, abre en el navegador la dirección indicada (normalmente `http://localhost:5173`). Los precios solo funcionan en la aplicación de Android, porque Cardmarket y TCGCSV bloquean las consultas desde el navegador.

**Probar y crear el APK**

```
npm test
npm run apk
```

Después encontrarás `Yu-Gi-Oh-Scanner.apk` en la carpeta del proyecto. Está firmado con la clave de depuración de tu ordenador, por lo que no se puede instalar sobre la versión de GitHub. Desinstálala antes. **Al hacerlo se pierde la colección de la aplicación.**

Sets nuevos: ejecuta uno tras otro `npm run download`, `npm run catalog`, `npm run names` y `npm run index`. Esto descarga todas las imágenes de cartas y tarda mucho.

Fuentes, mediciones y tecnología (en alemán): [DOKU.md](DOKU.md)

## Licencia
El código fuente está bajo la [licencia MIT](LICENSE): puedes usarlo, modificarlo y compartirlo siempre que incluyas el texto de la licencia. Quedan excluidos los logotipos, los fondos y las imágenes de las cartas. Los componentes de terceros tienen sus propias licencias:
- Listas de sets, números de carta y parte de los nombres: [Yugipedia](https://yugipedia.com), CC BY-SA 4.0. El catálogo creado a partir de ellos tiene la misma licencia.
- [YGOJSON](https://github.com/iconmaster5326/YGOJSON): MIT
- Datos e imágenes de cartas: [YGOPRODeck](https://ygoprodeck.com). Imágenes de las cartas © Konami.
- Precios: Cardmarket (archivo de precios público) y TCGplayer a través de [TCGCSV](https://tcgcsv.com), tipo de cambio de [Frankfurter](https://frankfurter.dev)
- [DINOv2](https://huggingface.co/onnx-community/dinov2-small) y [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR): Apache-2.0
- Capacitor, Preact, ONNX Runtime: MIT

Proyecto de fans no oficial, sin relación con Konami, Cardmarket ni PSA. Yu-Gi-Oh! y las imágenes de las cartas pertenecen a sus respectivos titulares.

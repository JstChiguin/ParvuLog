# 🌱 ParvuLog

ParvuLog es una aplicación web para educadoras de párvulos y equipos educativos que necesitan sistematizar las actividades de la jornada mediante voz o texto.

Versión actual: **v1.0.0**

**Aplicación:** https://parvulog.chiguin.com

Dirección alternativa (GitHub Pages): https://jstchiguin.github.io/ParvuLog/

## Funcionalidades

- 🎤 Dictado por voz y edición manual de actividades.
- 🏷️ Clasificación por tipo de actividad, sala, participantes, observaciones y logros.
- 📒 Bitácora con consulta por fecha, sin límite de registros ni borrado automático.
- ✏️ Edición y eliminación de registros.
- 📊 Informes, impresión y exportación a Word (.docx).
- 💾 Respaldo: exportar e importar registros, con validación previa y sin sobrescribir los existentes.
- ❔ Recorrido guiado, disponible en el primer ingreso y desde el botón Ayuda.
- 📱 Interfaz adaptada a computadores y dispositivos móviles.

## Privacidad

- Los registros se guardan **solo en el navegador** (`localStorage`), sin cifrar. No existe servidor propio, analítica ni rastreadores.
- El **dictado depende del navegador**: el audio puede enviarse a su proveedor para transcribirlo. No es un procesamiento necesariamente local.
- Evita registrar nombres, RUT, diagnósticos u otra información que identifique a niñas, niños o familias.
- Cada dirección web tiene su propio almacenamiento. Para pasar de una dirección a otra, exporta un respaldo en la antigua e impórtalo en la nueva.

## Respaldo y restauración

**Exportar:** en la bitácora, presiona **Exportar respaldo**. Se descarga un archivo `respaldo-parvulog-AAAA-MM-DD.json` con todos los registros.

**Restaurar:** presiona **Importar respaldo** y elige el archivo. Se valida antes de usarlo, se pide confirmación y solo se agregan los registros que faltan: no se sobrescribe ni se elimina ninguno.

El archivo **no va cifrado**. Guárdalo en un lugar privado, fuera de repositorios y de carpetas sincronizadas que otras personas puedan ver.

### Respaldar desde una versión anterior a la 1.0.0

Las versiones anteriores no tienen botón de exportación y conservan como máximo 40 registros. En el navegador y equipo donde registraste, abre la aplicación, entra en la consola de desarrollo (F12) y ejecuta:

```js
(()=>{const d=localStorage.getItem('parvuLogHistory');if(!d){alert('No hay registros en este navegador');return}const b=new Blob([JSON.stringify({aplicacion:'ParvuLog',formato:1,registros:JSON.parse(d)},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='respaldo-parvulog-antes-de-actualizar.json';a.click()})()
```

Todo ocurre en tu equipo. El archivo se restaura con **Importar respaldo**.

Después de actualizar, la bitácora muestra los registros del día; los anteriores están en **Todas las fechas**.

### Pasar los registros a la dirección oficial

Cada dirección guarda sus propios datos. Si registraste en la dirección alternativa, exporta allí el respaldo e impórtalo en https://parvulog.chiguin.com.

## Arquitectura

```
js/dominio          reglas de registros, respaldos y texto
js/aplicacion       casos de uso de la bitácora
js/infraestructura  almacenamiento, voz, Word y archivos
js/presentacion     componentes de interfaz
estilos             hojas de estilo
librerias, fuentes  dependencias alojadas localmente, con sus licencias
```

## Tecnologías

HTML5, CSS3, JavaScript (módulos), Web Speech API y docx 8.5.0. Fuentes Nunito y Lora (SIL OFL). Pruebas con `node:test`, Playwright y axe-core.

## Ejecución local

Requiere Node.js 22 o superior. Los módulos de JavaScript necesitan un servidor: abrir `index.html` directamente desde el disco no funciona.

```
npm install
npm run iniciar
```

Luego abre http://localhost:4180.

## Pruebas

```
npm test
```

Ejecuta las pruebas unitarias y de integridad, y las de navegador en tamaños de escritorio y móvil. En local utilizan Microsoft Edge instalado; en CI, Chromium.

## Auditoría de una publicación

```
npm run auditar -- https://parvulog.chiguin.com/
```

Recorre la aplicación publicada con datos ficticios, en un perfil temporal, y revisa funcionamiento, firma, favicon, enlaces, solicitudes externas y cabeceras.

## Publicación en Cloudflare Pages

| Ajuste | Valor |
|---|---|
| Dominio | `parvulog.chiguin.com` |
| Rama de producción | `main` |
| Comando de compilación | `npm run construir` |
| Directorio de salida | `dist` |

Las cabeceras de seguridad se definen en `_headers`. La publicación en GitHub Pages sigue funcionando desde la raíz del repositorio, pero sin esas cabeceras (solo la política incluida en el documento).

## Autoría

by Chiguin · [chiguin.com](https://chiguin.com) · contacto@chiguin.com

# Abrir el almanaque

1. Si recibiste un ZIP, extrae los archivos en tu equipo. No uses el visor del ZIP.
2. Abre `index.html` con doble clic en Chrome, Edge o Firefox. No hace falta instalar nada ni tener Internet.
3. Para tachar fechas y escribir notas, pulsa **Mi almanaque**.

`abrir-almanaque.html` es una copia independiente que usa JavaScript sin importar otros archivos. Puedes llevarla sola a otro equipo. En la vista web, **Descargar aplicación** guarda esa copia como `Almanaque-portatil.html`.

## Conservar tus datos

El archivo HTML no incluye proyectos ni notas. Los conserva el navegador y pueden no estar disponibles si cambias de perfil o mueves el archivo. Antes de cambiar de copia, guarda estos datos por separado:

- Proyectos: **Proyectos > Exportar**. Para recuperarlos, usa **Proyectos > Importar**.
- Notas y tachados: **Mi almanaque > Opciones > Exportar anotaciones**. Para recuperarlos, usa **Importar** en el mismo lugar.

## Solo si modificas el código

Con las dependencias instaladas (`npm ci`), usa `npm run dev` para desarrollar. Para publicar cambios en `src`, ejecuta, en este orden:

1. `node scripts/actualizar-portatil.mjs` actualiza `abrir-almanaque.html` y el bloque generado de `index.html`.
2. `npm run build` genera `dist/index.html` con el código actual y la copia descargable.
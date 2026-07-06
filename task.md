# Metalduo SPA — Task List (Fase 3: Aprendizaje Continuo)

## Base de Datos (Firestore)
- [/] Diseñar modelo para colección `ejemplos_aprendizaje` en Firestore

## API Backend updates
- [ ] app/api/cotizar/route.ts — Consultar ejemplos de éxito de Firestore e inyectarlos como Few-Shot Examples en el systemInstruction de Gemini 2.5/3

## Admin Updates
- [ ] app/api/guardar-ejemplo/route.ts — Nuevo endpoint para guardar un ejemplo corregido por el administrador en Firestore
- [ ] app/admin/page.tsx — Añadir interfaz en el detalle del Lead para:
  - [ ] Visualizar el desglose de precios editable
  - [ ] Botón "Guardar como Ejemplo de Éxito para la IA"
  - [ ] Guardar la versión final corregida en la base de datos de aprendizaje

## Verificación
- [ ] Ejecutar build de producción (`npm run build`)
- [ ] Probar el flujo de cotización posterior a la inserción de un ejemplo y confirmar la asimilación del conocimiento por parte de la IA

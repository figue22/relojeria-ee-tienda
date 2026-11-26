# Constitución del proyecto — Relojería EE

1. **Simplicidad del stack:** usar solo el stack aprobado (Next.js+TS, PostgreSQL/Prisma, Auth.js, Cloudinary/Supabase Storage, Resend, Netlify Free por decisión del cliente, en sustitución de la recomendación previa de Vercel Pro); toda dependencia o servicio nuevo requiere justificación y actualización del backlog/docs.
2. **Spec y código alineados:** implementar según criterios de aceptación de la HU en `Docs_Proyecto/Planeacion` o `specs/`; ningún cambio de alcance/regla se fusiona sin actualizar la spec/planeación correspondiente.
3. **Lógica separada de interfaz:** precios, stock, pedidos y WhatsApp residen en `lib/`/dominio reutilizable; `app/` y `components/` manejan presentación, estado de UI y orquestación.
4. **Tests en lo crítico:** toda lógica crítica (precios, stock/variantes, estados de pedido, permisos admin) tiene pruebas automatizadas que se ejecutan en CI antes de merge.
5. **Protección de datos:** secretos solo en `.env` (nunca en repo/logs), sin almacenar datos de tarjetas, contraseñas cifradas, `/admin` protegido, entradas validadas y consentimiento de datos en checkout.
6. **Idioma consistente:** identificadores de código, rutas técnicas y commits en inglés/técnico estable; UI, mensajes al usuario y documentación de negocio en español (Colombia), coherentes con la planeación.

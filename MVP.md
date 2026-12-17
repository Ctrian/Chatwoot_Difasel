# Difasel Ventas · Plan del MVP

**Objetivo**  
Desde una conversación de Chatwoot, un vendedor identifica al cliente, prepara una cotización con productos de Contífico, revisa el PDF y lo envía al mismo chat. Otra persona del equipo debe poder comprobar qué se envió, cuándo y por quién.

El primer hito es una cotización enviada a una conversación de prueba. La emisión fiscal y la escritura en Odoo tienen hitos independientes. El [README](README.md) explica cómo ejecutar el proyecto.

## 1. Pestaña en Chatwoot y acceso de prueba

La [lista de pendientes de despliegue](toDo.md) detalla qué revisar en Caddy y Docker antes de conectar la pestaña.

- [x] Preparar el repositorio y una demo local sin credenciales con dos conversaciones ficticias.
- [x] Solicitar el contexto con `chatwoot-dashboard-app:fetch-info`, validar origen y ventana, y descartar respuestas atrasadas al cambiar de conversación.
- [x] Mostrar cliente, teléfono, correo, conversación, estado y agente en una vista adaptable.
- [x] Preparar acceso de un agente piloto y verificación de perfil, cuenta y conversación por API desde el servidor.
- [x] Incluir pruebas locales y configuración de Docker Compose independiente.
- [ ] Confirmar versión de Chatwoot, dominio HTTPS, proxy y disponibilidad de Dashboard Apps. Revisar créditos, vencimiento y presupuesto de AWS antes de arrancar la instancia.
- [ ] Con el EC2 en marcha, verificar DNS y certificado. Configurar el origen de la pestaña, el ID de cuenta y el token de un agente de prueba con acceso limitado.
- [ ] Desplegar el contenedor detrás del proxy. Registrar **Difasel Ventas** en Ajustes → Integraciones → Dashboard Apps.
- [ ] Abrir dos conversaciones de prueba en la web de escritorio y en el navegador del móvil. Verificar cambio de cliente, bloqueo de otro agente y cierre de sesión. Probar la app móvil nativa aparte si se va a usar.

**Cierre de fase** — La pestaña funciona en la instalación real, solo muestra la conversación autorizada y no deja datos del cliente anterior. Para esta prueba basta una bandeja web. WhatsApp puede esperar.

## 2. Clientes y catálogo de Contífico

- [ ] Validar acceso a la API v2 con credenciales de prueba guardadas en el servidor. Reservar el token POS para operaciones que lo requieran. No usar datos reales en la demo.
- [ ] Buscar por RUC o cédula, confirmar razón social y resolver coincidencias ambiguas. Evitar asociar automáticamente por teléfono.
- [ ] Guardar el vínculo entre cuenta, contacto y persona de Contífico en una base de datos de la integración. Prever varias oportunidades por cliente.
- [ ] Buscar por código o descripción y mostrar unidad, precio, impuestos y existencia por bodega. Acordar lista de precios y límites de descuento.
- [ ] Controlar paginación, límites de solicitudes, errores de acceso y caídas temporales. Registrar errores sin claves ni datos de clientes.

**Cierre de fase** — Se pueden consultar un cliente y dos productos conocidos y comparar sus datos con Contífico sin crear documentos.

## 3. Cotización y envío · cierre del MVP

- [ ] Confirmar en el entorno de prueba la creación de cotizaciones `COT`, su numeración y si existe un PDF descargable. Distinguirlas de las prefacturas `PRE`.
- [ ] Preparar líneas, cantidades, descuentos, vigencia, impuestos y total con aritmética decimal. Validar en el servidor y comparar con Contífico.
- [ ] Separar borrador, registro y envío. Guardar ID de operación y documento. Ante un tiempo de espera, reconciliar antes de volver a crear.
- [ ] Previsualizar el PDF de Contífico o generar uno con plantilla aprobada. Confirmar destinatario, conversación y total antes del envío.
- [ ] Adjuntar el PDF por la API de mensajes de Chatwoot. Registrar agente, fecha, conversación, ID de documento, mensaje y estado. Reenviar sin duplicar la cotización.
- [ ] Conectar WhatsApp cuando esté disponible y probar con un número interno. Validar plantilla de documento para envíos fuera de la ventana de 24 horas.
- [ ] Antes de ampliar el piloto, implementar sesiones por vendedor, permisos por bandeja, auditoría, política de retención y copias de seguridad.

**Prueba de aceptación** — Crear una cotización con dos productos, verificar el total y recibir el PDF en el chat de prueba. Simular doble clic, cambio de cliente y fallo del canal. No debe duplicarse el documento ni enviarse al contacto equivocado.

## 4. Factura electrónica · después del MVP

- [ ] Confirmar ambiente de pruebas, emisión electrónica, POS, secuencial, firma, impuestos, forma de pago y permisos con el responsable de facturación.
- [ ] Exigir revisión y confirmación explícita para emitir `FAC`. Guardar la relación con la cotización y bloquear duplicados incluso tras un reinicio.
- [ ] Consultar autorización del SRI. Distinguir pendiente, autorizado y rechazado del estado de cobro. Validar disponibilidad de `url_ride` y `url_xml` antes del envío.
- [ ] Probar rechazo, demora del SRI y reenvío del comprobante autorizado sin emitir otra factura.

## 5. Odoo CRM · condicionado al acceso a la API externa

- [ ] Verificar el tipo de alojamiento. En Odoo Online, Una aplicación gratis no incluye la API externa. Evaluar el plan Personalizado antes de programar la sincronización.
- [ ] Definir las etapas reales del equipo y seleccionar la oportunidad correcta si un cliente tiene varias. Guardar el ID de `crm.lead` por oportunidad.
- [ ] Leer las etapas permitidas, actualizar `stage_id` desde la pestaña y volver a leer el resultado. Registrar autor y evitar sobrescribir cambios recientes.
- [ ] Acordar qué eventos automatizar, por ejemplo pasar a «Cotización enviada» tras una entrega confirmada. Mantener la etapa comercial separada del estado de la conversación.

## Referencias

[Dashboard Apps](https://app.chatwoot.com/hc/user-guide/articles/1677691702-how-to-use-dashboard-apps) · [Mensajes con adjuntos](https://developers.chatwoot.com/api-reference/messages/create-new-message) · [WhatsApp](https://www.chatwoot.com/hc/user-guide/articles/1754940076-whatsapp-templates) · [Contífico v2](https://api.contifico.com/sistema/api/v2/documentacion/) · [API de Odoo](https://www.odoo.com/documentation/19.0/developer/reference/external_api.html) · [Capa gratuita de EC2](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-free-tier-usage.html)

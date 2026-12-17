# Pendientes de la fase 1 · Difasel Ventas

**Objetivo** — Abrir la ficha de ventas dentro de una conversación real de Chatwoot. En la demo, el selector de contactos simula la conversación que elegirá el agente en Chatwoot. La pestaña solo carga la ficha de `/panel`.

## Al recuperar acceso al servidor

Chatwoot y Caddy se ejecutan en Docker. La configuración de producción aún está pendiente de revisión.

- [ ] Revisar el **Caddyfile** activo. Identificar el bloque de Chatwoot, el destino de `reverse_proxy` y las cabeceras que puedan afectar a la pestaña.
- [ ] Revisar el **docker-compose.yaml de Chatwoot**. Comprobar la versión, los nombres de los servicios, las redes y los puertos internos. El [compose.yaml de este repositorio](compose.yaml) solo define el servicio de ventas.
- [ ] Si Caddy se administra desde otro proyecto de Compose, revisar también su servicio, redes y montaje del Caddyfile. Comprobar si utiliza la red del host.

Para la revisión bastan los fragmentos pertinentes sin secretos. Mantener fuera del repositorio público los archivos de producción, el `.env`, las claves y los certificados privados.

## Conectar la pestaña

- [ ] Confirmar el subdominio HTTPS del panel. El piloto requiere un origen distinto del de Chatwoot. Ambos pueden apuntar al mismo servidor. Verificar el DNS tras arrancar la instancia.
- [ ] Comprobar cómo llegará Caddy al panel. Si comparten una [red de Docker](https://docs.docker.com/compose/how-tos/networking/), probar `reverse_proxy ventas:4173` con el nombre del servicio verificado. En una red de tipo puente, `127.0.0.1` dentro de Caddy apunta al propio contenedor. Mantener el puerto 4173 sin acceso público.
- [ ] Validar la configuración de Caddy y el certificado HTTPS. Comprobar que el panel responde en `/healthz` y que Chatwoot sigue disponible.
- [ ] Configurar el [piloto de lectura](README.md#piloto-con-chatwoot-en-docker) y registrar la URL completa del panel, por ejemplo `https://ventas.example.com/panel`, en [Dashboard Apps](https://app.chatwoot.com/hc/user-guide/articles/1677691702-how-to-use-dashboard-apps).
- [ ] Probar dos conversaciones en escritorio y navegador móvil. Verificar que la ficha cambia de cliente sin conservar datos anteriores, que otro agente no obtiene acceso y que se puede cerrar sesión. Marcar los resultados en el [plan del MVP](MVP.md).

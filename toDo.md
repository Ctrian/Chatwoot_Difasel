# Pendientes de la fase 1 · Difasel Ventas

**Objetivo** — Abrir la ficha de ventas dentro de una conversación real de Chatwoot. En la demo, el selector de contactos simula la conversación que elegirá el agente en Chatwoot. La pestaña solo carga la ficha de `/panel`.

## Primera tarea al retomar · 18 de diciembre de 2026

- [ ] **Entender para qué sirve el subdominio de ventas antes de decidir si lo configuramos.** La propuesta sigue abierta. Para revisarla basta la demo local, sin encender AWS.

### Si todo se ve dentro de Chatwoot, ¿para qué sirve otra dirección?

La pestaña se ve dentro de Chatwoot, pero la ficha la genera otra aplicación, Difasel Ventas. El navegador necesita una dirección para pedirle esa ficha y mostrarla dentro de la conversación. Ese es el propósito de la dirección de ventas.

1. El vendedor abre Chatwoot en `chat.example.com` y elige una conversación.
2. Al entrar en **Difasel Ventas**, el navegador carga `https://ventas.example.com/panel` dentro de la pestaña. El vendedor sigue en Chatwoot y el cliente no necesita abrir ningún enlace.
3. Chatwoot indica qué conversación está activa. El panel verifica el acceso y muestra la ficha correspondiente.

Los dominios anteriores son ejemplos. Ambos nombres pueden apuntar a la misma instancia EC2. Caddy usa el nombre solicitado para dirigir cada petición al contenedor correspondiente. No hace falta contratar otro servidor.

**Por qué se propuso un subdominio** — El [piloto actual](server.mjs) exige que Chatwoot y el panel tengan orígenes web distintos. Es una decisión de diseño del piloto. Servir la ficha bajo una ruta del propio Chatwoot, como `chat.example.com/ventas`, requeriría adaptar la aplicación y revisar la configuración de Caddy.

- [ ] Probar el cambio de cliente en la demo e identificar qué parte reemplazará Chatwoot y qué parte seguirá mostrando Difasel Ventas.
- [ ] Resolver las dudas sobre las dos direcciones y decidir si se mantiene el subdominio propuesto. Dejar la fase 2 de Contífico para más adelante.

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

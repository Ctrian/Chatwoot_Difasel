# Difasel Ventas

Pestaña de consulta para Chatwoot. La fase 1 muestra el contacto y la conversación activa. El desarrollo está en `dev`. El [plan del MVP](MVP.md) contiene los hitos, pruebas de aceptación y tareas pendientes.

## Demo local

Se requiere Node.js 24. No hay dependencias que instalar ni se necesitan claves.

```sh
node --test
node server.mjs
```

Abre [el simulador](http://127.0.0.1:4173/). Cambia de Lucía a Diego y comprueba que el teléfono desaparece. Selecciona «Sin conversación activa» para vaciar la ficha. Detén el servidor con Ctrl+C. Las pruebas usan puertos locales temporales y respuestas simuladas.

El simulador incrusta la misma ruta `/panel` que usa el piloto. Solo se sirve en modo demo y escucha en la interfaz local. Los archivos se cargan al arrancar el proceso, por lo que debes reiniciar Node al editarlos.

## Piloto con Chatwoot en Docker

Este piloto es para **un agente de prueba en una cuenta de prueba**. Solo hace consultas de lectura. El código de acceso permite actuar con los permisos de lectura del token configurado. El mensaje del navegador por sí solo no autentica al agente. No compartas el código entre vendedores. No se requieren credenciales de Contífico, Odoo ni WhatsApp.

1. Revisa la versión de Chatwoot y crea o elige una bandeja de prueba. Identifica el número de cuenta en la ruta `/app/accounts/NUMERO/...`. Obtén el token de acceso personal del agente piloto desde su perfil. Usa permisos mínimos.
2. Prepara dos subdominios HTTPS del mismo dominio, por ejemplo `chat.example.com` y `ventas.example.com`. Esto permite usar la cookie de sesión en la pestaña. Verifica que el servidor pueda acceder al dominio de Chatwoot.
3. En un directorio separado del despliegue de Chatwoot, crea el archivo privado de configuración una sola vez.

```sh
git clone --branch dev https://github.com/Ctrian/Chatwoot_Difasel.git
cd Chatwoot_Difasel
umask 077
cp -n .env.example .env
openssl rand -hex 32
```

Edita `.env` en el servidor. Usa el valor aleatorio como `PILOT_CODE`, completa `CHATWOOT_API_TOKEN`, `CHATWOOT_ACCOUNT_ID` y los dos orígenes sin ruta ni barra final. Conserva el código en un gestor de contraseñas. Evita publicar la salida de la configuración completa de Compose.

4. Con el puerto 4173 libre, valida y arranca el contenedor desde esta carpeta.

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
curl -fsS http://127.0.0.1:4173/healthz
```

5. En el proxy HTTPS del host, dirige el subdominio del panel completo a `http://127.0.0.1:4173`. No abras ese puerto a Internet. Si el proxy está en otro contenedor, adapta la red de Docker para que alcance el servicio por su nombre. Mantén la política `frame-ancestors` que establece el panel. Una cabecera adicional `X-Frame-Options: SAMEORIGIN` o `DENY` en el proxy del panel bloquearía la pestaña. Comprueba que Chatwoot permita cargar ese origen en un iframe.
6. En Chatwoot web, abre **Ajustes → Integraciones → Dashboard Apps → Configurar**. Añade **Difasel Ventas** con la URL `https://ventas.example.com/panel`, sustituyendo el dominio. La raíz del piloto devuelve 404 intencionalmente. Abre una conversación de prueba con el agente configurado e introduce el código dentro de la pestaña.
7. Sigue las pruebas de cierre de la [fase 1](MVP.md). Para retirar el piloto, desactiva la Dashboard App y ejecuta `docker compose down` en esta carpeta.

## Funcionamiento y límites

- El panel solicita `appContext` a la ventana de Chatwoot y verifica el origen exacto. Al backend solo envía identificadores. Para el piloto, el servidor consulta [perfil](https://developers.chatwoot.com/api-reference/profile/fetch-user-profile) y [conversación](https://developers.chatwoot.com/api-reference/conversations/conversation-details) con la cabecera `api_access_token`. Comprueba que la versión instalada la admita y que entregue `currentAgent.id`, `conversation.id` y el ID del contacto.
- Una sesión dura 30 minutos. Un nuevo acceso o el reinicio del servicio invalida la sesión anterior. El código se rota cambiando `PILOT_CODE` en el servidor y recreando el contenedor. La sesión es independiente del cierre de sesión en Chatwoot. Usa **Cerrar sesión** en el panel antes de salir.
- Si el agente o el contacto no coinciden, el panel deniega la consulta. Si no llega el contexto, comprueba la URL, los orígenes HTTPS y el proxy. La ruta `/healthz` únicamente verifica que el proceso responde.
- El conector aún debe probarse en la instalación real. En esta fase no se guardan contactos, no se crean documentos y no se envían mensajes.

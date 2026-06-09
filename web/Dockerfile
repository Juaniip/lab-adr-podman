FROM nginx:alpine

# Copiar el dashboard
COPY index.html /usr/share/nginx/html/index.html

# Al arrancar, reemplazar los placeholders con las variables de entorno.
# Si no se pasan variables, usa "localhost" como default
# (útil para correr todo en una sola máquina sin configuración extra).
#
# Uso:
#   podman build -t techcorp-web .
#
#   Una sola máquina (sin -e):
#   podman run -d --name webserver -p 8080:80 techcorp-web
#
#   Aula con grupos en distintas máquinas:
#   podman run -d --name webserver -p 8080:80 \
#     -e IP_DB=192.168.1.X \
#     -e IP_MONITOR=192.168.1.X \
#     -e IP_POD=192.168.1.X \
#     techcorp-web

CMD ["/bin/sh", "-c", \
  "sed -i \"s/__IP_DB__/${IP_DB:-localhost}/g\" /usr/share/nginx/html/index.html && \
   sed -i \"s/__IP_MONITOR__/${IP_MONITOR:-localhost}/g\" /usr/share/nginx/html/index.html && \
   sed -i \"s/__IP_POD__/${IP_POD:-localhost}/g\" /usr/share/nginx/html/index.html && \
   nginx -g 'daemon off;'"]

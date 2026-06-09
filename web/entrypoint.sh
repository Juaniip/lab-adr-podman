#!/bin/sh
sed -i "s/__IP_DB__/${IP_DB:-localhost}/g"           /usr/share/nginx/html/index.html
sed -i "s/__IP_MONITOR__/${IP_MONITOR:-localhost}/g" /usr/share/nginx/html/index.html
sed -i "s/__IP_POD__/${IP_POD:-localhost}/g"         /usr/share/nginx/html/index.html
sed -i "s/__IP_API__/${IP_API:-localhost}/g"         /usr/share/nginx/html/index.html
exec nginx -g "daemon off;"

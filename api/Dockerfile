FROM node:20-alpine

WORKDIR /app

# Instalar el cliente de PostgreSQL
RUN npm install pg

COPY index.js .

# Variables de entorno con defaults
ENV DB_HOST=localhost
ENV DB_USER=postgres
ENV DB_PASS=pass
ENV DB_NAME=postgres

EXPOSE 3000

CMD ["node", "index.js"]

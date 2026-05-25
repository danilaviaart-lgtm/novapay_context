# Usamos directamente la imagen ligera de Nginx
FROM nginx:1.25-alpine

# Copiamos la carpeta 'dist' que acabamos de compilar localmente al contenedor
COPY dist /usr/share/nginx/html

# Copiamos tu configuración personalizada de Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

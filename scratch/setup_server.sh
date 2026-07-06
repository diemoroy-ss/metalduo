#!/usr/bin/env bash

# AWS Nginx & PM2 Setup Helper for Metalduo
# Run this on your AWS instance to configure the domain and initial run

echo "=== 1. Creando directorio del proyecto ==="
sudo mkdir -p /var/www/metalduo
sudo chown -R $USER:$USER /var/www/metalduo

echo "=== 2. Clonando repositorio (ejecuta esto manualmente si usa SSH keys) ==="
# git clone https://github.com/diemoroy-ss/metalduo.git /var/www/metalduo

echo "=== 3. Copiando configuración de Nginx ==="
sudo cp /var/www/metalduo/scratch/nginx_metalduo.conf /etc/nginx/sites-available/metalduo.santisoft.cl
sudo ln -sf /etc/nginx/sites-available/metalduo.santisoft.cl /etc/nginx/sites-enabled/

echo "=== 4. Validando Nginx y reiniciando ==="
sudo nginx -t && sudo systemctl restart nginx

echo "=== 5. Generando Certificado SSL con Certbot ==="
sudo certbot --nginx -d metalduo.santisoft.cl --non-interactive --agree-tos --email contacto@santisoft.cl

echo "=== 6. Inicializando servidor Next.js con PM2 en puerto 3010 ==="
# Recordatorio: El usuario debe crear el archivo /var/www/metalduo/.env.local antes de iniciar
cd /var/www/metalduo
# npm install
# npm run build
# PORT=3010 pm2 start npm --name "metalduo" -- run start

echo "=== ¡Listo! ==="

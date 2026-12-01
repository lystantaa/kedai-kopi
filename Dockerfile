FROM php:8.2-apache

# Install mbstring extension required by mb_strlen() in php/helpers.php and php/contact.php
RUN apt-get update \
    && apt-get install -y --no-install-recommends libonig-dev \
    && docker-php-ext-install mbstring \
    && rm -rf /var/lib/apt/lists/*

# Ensure .htaccess rules (including php/storage/.htaccess) are honored
RUN printf '<Directory /var/www/html>\n    AllowOverride All\n</Directory>\n' > /etc/apache2/conf-available/allow-override.conf \
    && a2enconf allow-override

WORKDIR /var/www/html
COPY . /var/www/html/

# Allow Apache (www-data) to write orders, messages, and rate-limit files into php/storage
RUN mkdir -p /var/www/html/php/storage \
    && chown -R www-data:www-data /var/www/html/php/storage \
    && chmod -R 750 /var/www/html/php/storage

EXPOSE 80

# Bind Apache to Render's dynamic $PORT (falls back to 80 locally)
CMD ["sh", "-c", "PORT_NUM=${PORT:-80}; sed -i \"s/Listen [0-9]\\+/Listen ${PORT_NUM}/g\" /etc/apache2/ports.conf && sed -i \"s/<VirtualHost \\*:[0-9]\\+>/<VirtualHost *:${PORT_NUM}>/g\" /etc/apache2/sites-available/000-default.conf && exec apache2-foreground"]

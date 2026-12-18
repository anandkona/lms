# Agnes CRT & LMS: the PHP 8.3 API (Apache). The React website is deployed separately (see DEPLOY.md).
FROM php:8.3-apache

# PostgreSQL driver for PHP (Neon). curl, mbstring and openssl are already part of this image.
RUN apt-get update && apt-get install -y --no-install-recommends libpq-dev \
    && docker-php-ext-install pdo_pgsql pgsql \
    && a2dismod -f mpm_event mpm_worker || true \
    && a2enmod mpm_prefork rewrite headers deflate \
    && rm -rf /var/lib/apt/lists/*

# only public/ is reachable from the web; the rest of the code stays outside the document root
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri "s#/var/www/html#${APACHE_DOCUMENT_ROOT}#g" /etc/apache2/sites-available/*.conf /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf \
    && printf '<Directory ${APACHE_DOCUMENT_ROOT}>\n  AllowOverride All\n  Require all granted\n</Directory>\n' > /etc/apache2/conf-available/agnes.conf \
    && printf 'AddOutputFilterByType DEFLATE application/json text/html text/css application/javascript text/plain image/svg+xml\n' > /etc/apache2/conf-available/agnes-gzip.conf \
    && printf '<IfModule mpm_prefork_module>\n  StartServers 6\n  MinSpareServers 6\n  MaxSpareServers 16\n  MaxRequestWorkers 24\n  MaxConnectionsPerChild 0\n</IfModule>\n' > /etc/apache2/conf-available/agnes-workers.conf \
    && a2enconf agnes agnes-gzip agnes-workers

# keep worker processes alive: each one holds an open database connection (DB_PERSISTENT), and a new process
# has to open a fresh TLS connection to the cloud database first (the occasional 1-2 s slow request)
# production PHP settings: no error text sent to the browser, sensible upload size for lesson files
RUN { echo 'display_errors=Off'; echo 'log_errors=On'; echo 'upload_max_filesize=25M'; echo 'post_max_size=26M'; echo 'expose_php=Off'; echo 'session.cookie_httponly=1'; } > /usr/local/etc/php/conf.d/agnes.ini

WORKDIR /var/www/html
COPY app ./app
COPY config ./config
COPY database ./database
COPY public ./public
COPY routes ./routes
RUN mkdir -p storage/logs storage/cache storage/sessions storage/materials storage/submissions storage/certificates \
    && chown -R www-data:www-data storage

# Render, Railway and Fly give the port in $PORT; Apache listens on it.
# A mounted volume (Railway/Render disk) starts empty and root-owned and hides the folders created at build time,
# so recreate them and fix ownership on every start before Apache runs.
RUN printf '%s\n' '#!/bin/bash' \
 'set -e' \
 'rm -f /etc/apache2/mods-enabled/mpm_event.* /etc/apache2/mods-enabled/mpm_worker.*' \
 'a2enmod mpm_prefork >/dev/null 2>&1 || true' \
 'mkdir -p /var/www/html/storage/logs /var/www/html/storage/cache /var/www/html/storage/sessions /var/www/html/storage/materials /var/www/html/storage/submissions /var/www/html/storage/certificates' \
 'chown -R www-data:www-data /var/www/html/storage || true' \
 'sed -ri "s/Listen 80/Listen ${PORT:-80}/; s/:80>/:${PORT:-80}>/" /etc/apache2/ports.conf /etc/apache2/sites-available/000-default.conf' \
 'exec apache2-foreground' > /usr/local/bin/start.sh && chmod +x /usr/local/bin/start.sh
CMD ["/usr/local/bin/start.sh"]

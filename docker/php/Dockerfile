FROM composer:2 AS dependencies
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-interaction --prefer-dist --no-progress

FROM php:8.4-apache
RUN docker-php-ext-install pdo_mysql
COPY --from=dependencies /usr/bin/composer /usr/local/bin/composer
COPY docker/php/000-default.conf /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html
COPY --from=dependencies /app/vendor ./vendor
COPY . .
RUN mkdir -p var && chown -R www-data:www-data var

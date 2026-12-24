FROM composer:2 AS composer

FROM mediawiki:1.43

# MediaWiki core ships a pre-installed vendor directory but no Composer binary
# or lock file. Copy Composer from the official image and install SMW through
# MediaWiki's supported composer.local.json mechanism.
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
COPY composer.local.json /var/www/html/composer.local.json
WORKDIR /var/www/html
# Optional build-time CA bundle for environments that inspect TLS traffic.
# Normal builds do not pass this secret and use the image's CA store.
RUN --mount=type=secret,id=extra_ca_cert,required=false \
    if [ -f /run/secrets/extra_ca_cert ]; then \
        cp /run/secrets/extra_ca_cert /usr/local/share/ca-certificates/extra-ca.crt \
        && update-ca-certificates; \
    fi \
    && apt-get update \
    && apt-get install -y --no-install-recommends unzip \
    && rm -rf /var/lib/apt/lists/* \
    && COMPOSER_MEMORY_LIMIT=-1 composer update \
        --no-dev \
        --no-interaction \
        --no-progress \
        --optimize-autoloader \
    && rm -f /usr/local/bin/composer

COPY LocalSettings.php /opt/smw/LocalSettings.php
COPY apache-smw.conf /etc/apache2/conf-enabled/smw.conf
COPY entrypoint.sh /usr/local/bin/smw-entrypoint
COPY template-study.wiki /opt/smw/template-study.wiki
RUN chmod +x /usr/local/bin/smw-entrypoint

ENTRYPOINT ["/usr/local/bin/smw-entrypoint"]
CMD ["apache2-foreground"]

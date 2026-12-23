# Ruby 2.5.1 only ships an amd64 image; docker-compose.yml runs it under
# emulation on Apple Silicon.
FROM ruby:2.5.1

# ruby:2.5.1 is based on Debian stretch, whose packages are only on archive.debian.org now.
RUN sed -i -E 's#https?://(deb|security)\.debian\.org#http://archive.debian.org#g; /stretch-updates/d' /etc/apt/sources.list \
    && echo 'Acquire::Check-Valid-Until "false";' > /etc/apt/apt.conf.d/99archive \
    && echo 'Acquire::AllowInsecureRepositories "true";' > /etc/apt/apt.conf.d/99insecure \
    && apt-get update \
    && apt-get install -y --no-install-recommends --allow-unauthenticated \
        build-essential \
        ca-certificates \
        git \
        libffi-dev \
        libpq-dev \
        libxml2-dev \
        libxslt1-dev \
        libyaml-dev \
        zlib1g-dev \
        shared-mime-info \
    && rm -rf /var/lib/apt/lists/*

# Match the Bundler version pinned in Gemfile.lock.
RUN gem install bundler -v 1.16.6 --no-document

WORKDIR /app

COPY Gemfile Gemfile.lock ./
RUN bundle config build.nokogiri --use-system-libraries \
    && bundle _1.16.6_ install --jobs 4 --retry 3

COPY . .

EXPOSE 3000
CMD ["bundle", "_1.16.6_", "exec", "rails", "server", "-b", "0.0.0.0"]

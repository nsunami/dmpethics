# dmpethics


[![DOI](https://zenodo.org/badge/150131683.svg)](https://zenodo.org/badge/latestdoi/150131683)


Dmpethics is a web application that helps researchers going through the ethics approval process. It is connected with a Semantic MediaWiki, which is used to make the ethics process public, transparent and searchable.


# Installing / Getting started
Dmpethics is divided into a front-end and back-end application. 

## dmp-back
A Ruby on Rails API application that controls and manages data for the frontend. Handles all requests to the MediaWiki action API.

### Requirements
* Ruby 2.5.1
* Ruby on Rails 5.2.2.

### Installation with Docker (recommended on macOS)

The app requires Ruby 2.5.1 and Bundler 1.16.6, which do not work with current
Homebrew Ruby versions. Docker runs the legacy stack for you.

<pre>
cd dmpethics-back
docker compose up --build
</pre>

The API is then available at `http://localhost:3000`. The development database
is created and migrated automatically on startup. PostgreSQL is exposed on port
5433 if you need to connect from the host.

Useful commands:

<pre>
docker compose run --rm web bundle exec rails console
docker compose run --rm web bundle exec rails db:migrate
docker compose down        # stop (keeps the database volume)
docker compose down -v     # stop and delete the database volume
</pre>

On Apple Silicon the Ruby container runs as `linux/amd64` under emulation.

### Installation without Docker

Ruby 2.5.1 and Bundler 1.16.6 are required (e.g. via `ruby-build`/`mise` with
OpenSSL 1.1).

<pre>
cd dmpethics-back
bundle install
rails db:create
rails db:migrate
</pre>

This installs all needed Ruby gems and creates and migrates the database.

### Run
<pre>
rails server
</pre>
After the server has been started, it runs by default on localhost:3000.

## dmp-front
A Vue.js application that provides an interface. Uses axios for GET/POST/PUT/DELETE requests to the backend.

### Requirements
* Vue2
* Node.js 22
* Yarn

### Installation
<pre>
cd dmpethics-front
yarn install
</pre>

This install all needed dependencies.

### Run 
<pre>
yarn serve
</pre>
After the server has been started, it runs by default on localhost:4000.

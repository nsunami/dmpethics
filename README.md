# dmpethics


[![DOI](https://zenodo.org/badge/150131683.svg)](https://zenodo.org/badge/latestdoi/150131683)


Dmpethics is a web application that helps researchers going through the ethics approval process. It is connected with a Semantic MediaWiki, which is used to make the ethics process public, transparent and searchable.


# Installing / Getting started
Dmpethics is divided into a front-end and back-end application. 

## Run the full stack with Docker (recommended on macOS)

The backend requires Ruby 2.5.1 and Bundler 1.16.6, which do not work with
current Homebrew Ruby versions. Docker runs the legacy backend stack together
with the Node 22 frontend. Requires Docker Desktop.

From the repository root:

<pre>
docker compose up --build
</pre>

* Frontend: `http://localhost:4000`
* Backend API: `http://localhost:3000`
* PostgreSQL (if connecting from the host): `localhost:5433`

The backend's development database is created and migrated automatically on
startup, and both frontend and backend run in development mode with source
bind-mounted for live reload. On Apple Silicon the Ruby 2.5.1 container runs as
`linux/amd64` under emulation.

Useful commands (run from the repository root):

<pre>
docker compose run --rm web bundle exec rails console
docker compose run --rm web bundle exec rails db:migrate
docker compose up --build web db   # backend only
docker compose down                # stop (keeps the database volume)
docker compose down -v             # stop and delete the database volume
</pre>

### Semantic MediaWiki (optional profile)

The "Save and submit to Wiki" flow uses MediaWiki with Semantic MediaWiki.
The wiki services are behind the `smw` Compose profile:

<pre>
docker compose --profile smw up --build
</pre>

* Wiki: `http://localhost:8080/smw/`
* Wiki API: `http://localhost:8080/smw/api.php`
* Backend reaches the API at `http://smw/smw/api.php`

On first start the SMW container installs MediaWiki, enables Semantic
MediaWiki, runs database updates, creates the configured users, and seeds a
`Template:Study` page. Data persists in the `smw_db_data` and `smw_images`
volumes. To reset the wiki:

<pre>
docker compose --profile smw down
docker volume rm dmpethics_smw_db_data dmpethics_smw_images
docker compose --profile smw up --build
</pre>

Local defaults (override via environment variables):

* Wiki admin: `Verena` / `dmpethics-local-smw-admin-password`
* Bot login: `Verena@editbot` / `dmpethicslocaldevbotpassword2026`
* Public wiki URL: `http://localhost:8080/smw`
* Bot password format: MediaWiki bot passwords must be at least 32 chars using
  only `a`–`w` and digits (set via `SMW_BOT_PASSWORD`).

Other SMW environment variables: `SMW_PUBLIC_URL`, `SMW_API_URL`,
`SMW_ADMIN_USER`, `SMW_ADMIN_PASSWORD`, `SMW_BOT_USERNAME`, `SMW_BOT_GRANTS`,
`SMW_DB_NAME`, `SMW_DB_USER`, `SMW_DB_PASSWORD`.
Only Semantic MediaWiki is installed; Page Forms/Special:FormEdit are not.

## dmp-back
A Ruby on Rails API application that controls and manages data for the frontend. Handles all requests to the MediaWiki action API.

### Requirements
* Ruby 2.5.1
* Ruby on Rails 5.2.2.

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

### Installation without Docker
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

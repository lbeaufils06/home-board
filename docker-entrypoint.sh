#!/bin/sh
set -eu

resolve_server_path() {
  case "$1" in
    /*) printf '%s\n' "$1" ;;
    *) printf '/app/server/%s\n' "${1#./}" ;;
  esac
}

database_path="$(resolve_server_path "${DATABASE_PATH:-./data/database.sqlite}")"
uploads_path="$(resolve_server_path "${UPLOADS_PATH:-./data}")"
database_directory="$(dirname "$database_path")"

for directory in "$database_directory" "$uploads_path"; do
  case "$directory" in
    /|/app|/app/server)
      echo "Refus de modifier les droits d'un dossier système : $directory" >&2
      exit 1
      ;;
  esac
done

mkdir -p "$database_directory" "$uploads_path"

# Un bind mount remplace les droits préparés pendant le build. SQLite doit
# pouvoir écrire la base ainsi que ses fichiers journal dans le dossier parent.
chown -R node:node "$database_directory" "$uploads_path"
chmod -R u+rwX "$database_directory" "$uploads_path"

exec su-exec node "$@"

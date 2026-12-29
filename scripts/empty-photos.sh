#!/usr/bin/env bash
# Deletes every photo in the photos bucket. The "Empty the database" workflow runs it.
# Supabase blocks SQL deletes on storage tables, so this calls the Storage API.
# Needs PROJECT_URL (the Supabase project address) and SECRET_KEY (a secret API key, never printed).
set -euo pipefail

# The key goes to curl through a file handle. An argument shows in the list of running programs.
post() {
  curl -fsS --max-time 30 -X POST "$PROJECT_URL/storage/v1/$1" \
    -H @<(printf 'apikey: %s\n' "$SECRET_KEY") -H 'Content-Type: application/json' -d "$2"
}

stop() { echo "::error::Stopped. $1 The database did not change. $2"; exit 1; }
failed() { stop "The call to delete the photos failed." "Run this again."; }

post bucket/photos/empty '{}' > /dev/null || failed

# Supabase only queues the delete and answers at once. So wait until the bucket has no files.
for _ in $(seq "${TRIES:-60}"); do
  left=$(post object/list/photos '{"prefix":"","limit":1}' | jq length) || failed
  if [ "$left" = 0 ]; then echo "The photos bucket is empty."; exit 0; fi
  sleep 5
done
stop "Supabase did not delete all photos yet." "Run this again in a few minutes."

#!/usr/bin/env bash
# Removes the sign-in of everyone who deleted their account. Their data is already gone.
# Someone who signed in again and started over is left alone.
#   scripts/remove-deleted-accounts.sh local                     the backend on this computer
#   scripts/remove-deleted-accounts.sh backend --env production  the live one
set -euo pipefail
cd "$(dirname "$0")/.."
where=${1:?"Say which backend: local, or backend --env production"}; shift
run() { if [ "$where" = local ]; then scripts/amplify.sh local "$@"; else scripts/amplify.sh "$@"; fi; }
query() { if [ "$where" = local ]; then run db query "$1"; else run db query "$1" "${@:2}" --output json; fi; }

query "delete from public.deletion_requests d using public.profiles p where p.user_id = d.user_id" "$@" > /dev/null
ids=$(query "select user_id from public.deletion_requests order by asked_at" "$@" | grep -o '"user_id": *"[^"]*"' | cut -d'"' -f4 || true)
[ -n "$ids" ] || { echo "Nobody to remove."; exit 0; }
for id in $ids; do run backend user delete --id "$id" --yes "$@" > /dev/null && echo "Removed $id"; done

#!/usr/bin/env bash
# Render the Swarm stack and the Nginx configuration with an inventory, then validate them with
# `docker stack config` and `nginx -t` (in a container, self-signed certificates).
# Usage: deploy/tests/render-check.sh [environment | inventory hosts.yml]   (default: staging)
#   e.g. deploy/tests/render-check.sh deploy/tests/inventories/multisite/hosts.yml   (3 site groups, 2 nodes)
# Without Docker, only the rendering and the inventory checks run.
set -Eeuo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ANSIBLE_DIR="$HERE/../ansible"
TARGET="${1:-staging}"
NGINX_IMAGE="${NGINX_IMAGE:-nginx:1.24-alpine}"   # Ubuntu 24.04 ships 1.24
OUT="${RENDER_DIR:-$(mktemp -d)}"   # RENDER_DIR=<dir>: keep the rendered files there
[[ -n "${RENDER_DIR:-}" ]] || trap 'rm -rf "$OUT"' EXIT

if [[ -f "$TARGET" ]]; then INVENTORY="$(cd "$(dirname "$TARGET")" && pwd)/$(basename "$TARGET")"
else INVENTORY="$ANSIBLE_DIR/inventories/$TARGET/hosts.yml"; fi
[[ -f "$INVENTORY" ]] || { echo "no inventory $INVENTORY" >&2; exit 2; }

echo "== render ($INVENTORY)"
ANSIBLE_CONFIG="$ANSIBLE_DIR/ansible.cfg" ansible-playbook "$HERE/render.yml" \
    --inventory "$INVENTORY" --extra-vars "render_dir=$OUT" >"$OUT/ansible.log" \
    || { cat "$OUT/ansible.log" >&2; exit 1; }
echo "ok"

echo "== stack.yml content"
grep -q 'p@ss' "$OUT/stack.yml" && { echo "secret value leaked into stack.yml" >&2; exit 1; }
python3 - "$OUT" <<'PY'
import json, sys, yaml
out = sys.argv[1]
data = json.load(open(out + "/targets.json"))
stack = yaml.safe_load(open(out + "/stack.yml"))
assert set(stack["services"]) == set(data["instances"]), "one service per instance"
for name, instance in data["instances"].items():
    env = stack["services"][name]["environment"]
    assert env["HOSTNAME"] == instance["address"] and env["PORT"] == str(instance["port"]), name
    assert env["SITES"] and "GATEWAY_GUARD_SECRET" not in env, name
    test = stack["services"][name]["healthcheck"]["test"]
    assert test[-1] == "http://%s:%s/healthz" % (instance["address"], instance["port"]), test
first = [name for name, service in stack["services"].items() if service["image"].endswith(":0.1.0-abcd123")]
assert len(first) == 1, first
first = first[0]
assert stack["services"][first]["environment"]["GATEWAY_GUARD_SECRET_FILE"] == "/run/secrets/GATEWAY_GUARD_SECRET"
assert stack["services"][first]["secrets"][0]["target"] == "GATEWAY_GUARD_SECRET"
print("ok: %d instances, %d site groups" % (len(data["instances"]), len({i["group"] for i in data["instances"].values()})))
PY

if ! command -v docker >/dev/null 2>&1; then
    echo "docker not found: skipped docker stack config and nginx -t"
    exit 0
fi

echo "== docker stack config"
docker stack config --compose-file "$OUT/stack.yml" >/dev/null
echo "ok"

mkdir -p "$OUT/le/live"
for cert in $(sed -n 's|^ *ssl_certificate /etc/letsencrypt/live/\(.*\)/fullchain.pem;|\1|p' "$OUT/site-https.conf" | sort -u); do
    mkdir -p "$OUT/le/live/$cert"
    openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj "/CN=$cert" \
        -keyout "$OUT/le/live/$cert/privkey.pem" -out "$OUT/le/live/$cert/fullchain.pem" 2>/dev/null
done
chmod -R a+rX "$OUT"

for site in http https partial; do
    echo "== nginx ($site site, $NGINX_IMAGE)"
    docker run --rm \
        -v "$OUT/upstreams.conf:/etc/nginx/conf.d/ttbt-upstreams.conf:ro,z" \
        -v "$OUT/site-$site.conf:/etc/nginx/conf.d/ttbt.conf:ro,z" \
        -v "$OUT/le:/etc/letsencrypt:ro,z" \
        --entrypoint sh "$NGINX_IMAGE" -c 'rm -f /etc/nginx/conf.d/default.conf; nginx -t -q' \
        || { cat "$OUT/upstreams.conf" "$OUT/site-$site.conf" >&2; exit 1; }
    echo "ok"
done

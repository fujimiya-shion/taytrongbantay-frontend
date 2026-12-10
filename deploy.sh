#!/usr/bin/env bash
# Zero-downtime deploy of the Next.js frontend (taytrongbantay-frontend): Docker Swarm + Ansible + Nginx.
# Run ./deploy.sh -h for the usage. Details: docs/deploy.md.
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ANSIBLE_DIR="$ROOT/deploy/ansible"
ENV_DIR="$ROOT/deploy/env"
SCHEMA="$ENV_DIR/app-env.schema.yml"
APPENV="$ANSIBLE_DIR/filter_plugins/appenv.py"
DOCKERFILE="$ROOT/docker/node/Dockerfile"

DEFAULT_IMAGE="ghcr.io/fujimiya-shion/taytrongbantay-frontend"
IMAGE=""   # set per environment by use_image
PLATFORM="${DEPLOY_PLATFORM:-linux/amd64}"
VAULT_DIR="${TTBT_VAULT_DIR:-$HOME/.taytrongbantay}"

usage() {
    cat <<EOF
Usage:
  ./deploy.sh <environment> [image_tag]          Deploy (default tag: version of the current commit,
                                                 built and pushed when not in the registry yet)
  ./deploy.sh rollback <environment> <image_tag> Redeploy an image already in the registry (never builds)
  ./deploy.sh env init <environment>             Create deploy/env/<environment>.env (encrypted) and edit it
  ./deploy.sh env edit <environment>             Edit the encrypted environment file, then validate it
  ./deploy.sh env check <environment>            Validate the environment file
  ./deploy.sh version                            Print the image tag of the current commit

Environments: $(environments | tr '\n' ' ')
Image:        app_image in deploy/ansible/inventories/<environment>/group_vars/all/vars.yml,
              else $DEFAULT_IMAGE; DEPLOY_IMAGE overrides both
Platform:     $PLATFORM  (DEPLOY_PLATFORM)
Site groups:  DEPLOY_SERVICES=web,quiz rolls out only these keys of app_services (default: all),
              for a deploy or a rollback; the other groups keep their version
Vault:        password of <environment> read from $VAULT_DIR/vault-<environment> if it exists, else prompted
Local config: $VAULT_DIR/<environment>.conf (optional, KEY=value, never committed), e.g.
                DEPLOY_SSH_USER=root
                DEPLOY_SSH_KEY=~/.ssh/id_ed25519
EOF
}

die() { echo "deploy.sh: $*" >&2; exit 1; }
info() { echo "==> $*"; }

environments() {
    find "$ANSIBLE_DIR/inventories" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' 2>/dev/null | sort
}

require() {
    local tool
    for tool in "$@"; do
        command -v "$tool" >/dev/null 2>&1 || die "'$tool' is required but not installed"
    done
}

require_env() {
    local env="${1:-}"
    [[ -n "$env" ]] || { usage >&2; exit 2; }
    [[ "$env" =~ ^[a-z0-9_-]+$ && -f "$ANSIBLE_DIR/inventories/$env/hosts.yml" ]] \
        || die "unknown environment '$env' (available: $(environments | tr '\n' ' '))"
}

# Settings of this machine for an environment (SSH user / key...): $VAULT_DIR/<env>.conf, if it exists.
# Variables already set in the shell win.
load_local_config() {
    local file="$VAULT_DIR/$1.conf" line key value
    [[ -f "$file" ]] || return 0
    while IFS= read -r line || [[ -n "$line" ]]; do
        [[ "$line" =~ ^[[:space:]]*(#|$) ]] && continue
        [[ "$line" =~ ^[[:space:]]*(export[[:space:]]+)?([A-Z_][A-Z0-9_]*)=(.*)$ ]] || die "$file: invalid line '$line'"
        key="${BASH_REMATCH[2]}"
        value="${BASH_REMATCH[3]}"
        value="${value#[\"\']}"; value="${value%[\"\']}"
        [[ "$value" == "~/"* ]] && value="$HOME/${value#\~/}"
        [[ -n "${!key:-}" ]] || export "$key=$value"
    done <"$file"
}

# Image repository of an environment: DEPLOY_IMAGE > app_image in vars.yml > DEFAULT_IMAGE
use_image() {
    local vars="$ANSIBLE_DIR/inventories/$1/group_vars/all/vars.yml" configured=""
    if [[ -f "$vars" ]]; then
        configured="$(python3 -c 'import sys, yaml; print((yaml.safe_load(open(sys.argv[1])) or {}).get("app_image") or "")' "$vars")"
    fi
    IMAGE="${DEPLOY_IMAGE:-${configured:-$DEFAULT_IMAGE}}"
    [[ "$IMAGE" =~ ^[a-z0-9.-]+(:[0-9]+)?(/[a-z0-9._-]+)+$ ]] || die "invalid image repository '$IMAGE'"
}

# Site groups to roll out (DEPLOY_SERVICES=web,quiz), as a JSON list for Ansible
only_services_json() {
    local services="${DEPLOY_SERVICES:-}"
    [[ -z "$services" || "$services" =~ ^[a-z][a-z0-9]*(,[a-z][a-z0-9]*)*$ ]] \
        || die "invalid DEPLOY_SERVICES '$services' (keys of app_services, comma-separated)"
    python3 -c 'import json, sys; print(json.dumps([s for s in sys.argv[1].split(",") if s]))' "$services"
}

require_tag() {
    [[ "${1:-}" =~ ^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$ ]] || die "invalid image tag '${1:-}'"
}

# Image tag of HEAD from `git describe --tags --always`:
#   0.1.0 / v0.1.0 -> 0.1.0, 0.1.0-3-gabcd123 -> 0.1.0-abcd123, abcd123 (no tag) -> abcd123
head_version() {
    local described
    described="$(git -C "$ROOT" describe --tags --always --abbrev=7)"
    described="${described#v}"
    if [[ "$described" =~ ^(.+)-[0-9]+-g([0-9a-f]+)$ ]]; then
        described="${BASH_REMATCH[1]}-${BASH_REMATCH[2]}"
    fi
    # Docker tag charset: anything else (e.g. "/" in a tag name) becomes "-"
    printf '%s\n' "$described" | tr -c 'A-Za-z0-9_.\n-' '-'
}

env_file() { echo "$ENV_DIR/$1.env"; }

vault_id() {
    local password_file="$VAULT_DIR/vault-$1"
    if [[ -f "$password_file" ]]; then echo "$1@$password_file"; else echo "$1@prompt"; fi
}

is_encrypted_for() {
    local header
    header="$(head -n 1 "$1")"
    [[ "$header" == "\$ANSIBLE_VAULT;1.2;AES256;$2" ]]
}

# --- env -------------------------------------------------------------------

env_check() {
    local env="$1" file
    file="$(env_file "$env")"
    [[ -f "$file" ]] || die "$file does not exist: run ./deploy.sh env init $env"
    is_encrypted_for "$file" "$env" \
        || die "$file is not encrypted with the vault id '$env': run ansible-vault encrypt --vault-id $env@prompt --encrypt-vault-id $env $file"
    info "Checking $file"
    if ! ansible-vault view --vault-id "$(vault_id "$env")" "$file" | python3 "$APPENV" check "$SCHEMA"; then
        die "invalid environment file $file (problems listed above)"
    fi
}

cmd_env() {
    local action="${1:-}" env="${2:-}" file
    require ansible-vault python3
    require_env "$env"
    file="$(env_file "$env")"
    case "$action" in
        init)
            [[ ! -e "$file" ]] || die "$file already exists: use ./deploy.sh env edit $env"
            # Plaintext template, removed on exit (global: a RETURN trap would outlive this function)
            ENV_TMP="$(umask 077 && mktemp)"
            trap 'rm -f "$ENV_TMP"' EXIT
            python3 "$APPENV" template "$SCHEMA" >"$ENV_TMP"
            info "Encrypting $file with the vault id '$env'"
            ansible-vault encrypt --vault-id "$(vault_id "$env")" --encrypt-vault-id "$env" \
                --output "$file" "$ENV_TMP"
            rm -f "$ENV_TMP"
            ansible-vault edit --vault-id "$(vault_id "$env")" "$file"
            env_check "$env"
            ;;
        edit)
            [[ -f "$file" ]] || die "$file does not exist: run ./deploy.sh env init $env"
            ansible-vault edit --vault-id "$(vault_id "$env")" "$file"
            env_check "$env"
            ;;
        check)
            env_check "$env"
            ;;
        *)
            usage >&2
            exit 2
            ;;
    esac
}

# --- image -----------------------------------------------------------------

image_exists() {
    docker manifest inspect "$IMAGE:$1" >/dev/null 2>&1
}

build_and_push() {
    local tag="$1"
    [[ -f "$DOCKERFILE" ]] || die "$DOCKERFILE does not exist: nothing to build $IMAGE:$tag from"
    [[ -z "$(git -C "$ROOT" status --porcelain)" ]] \
        || die "uncommitted changes: commit or stash them before building $IMAGE:$tag"
    info "Building $IMAGE:$tag ($PLATFORM)"
    docker build \
        --file "$DOCKERFILE" \
        --target production \
        --platform "$PLATFORM" \
        --build-arg "APP_VERSION=$tag" \
        --build-arg "VCS_REF=$(git -C "$ROOT" rev-parse HEAD)" \
        --tag "$IMAGE:$tag" \
        "$ROOT"
    info "Pushing $IMAGE:$tag"
    docker push "$IMAGE:$tag" \
        || die "push failed: log in first with 'docker login ${IMAGE%%/*}' (token with write:packages)"
}

# --- deploy ----------------------------------------------------------------

run_playbook() {
    local action="$1" env="$2" tag="$3" only
    local -a extra=()
    [[ "$action" == "rollback" ]] && extra+=(--skip-tags provision)
    only="$(only_services_json)"
    info "Running Ansible ($action $env $IMAGE:$tag${DEPLOY_SERVICES:+, site groups $DEPLOY_SERVICES})"
    (
        cd "$ANSIBLE_DIR"
        ANSIBLE_CONFIG="$ANSIBLE_DIR/ansible.cfg" ansible-playbook site.yml \
            --inventory "inventories/$env/hosts.yml" \
            --vault-id "$(vault_id "$env")" \
            --extra-vars "app_env_name=$env app_image=$IMAGE app_version=$tag deploy_action=$action" \
            --extra-vars "$(python3 -c 'import json, sys; print(json.dumps({"deploy_user": sys.argv[1], "app_only_services": json.loads(sys.argv[2])}))' \
                "$(git -C "$ROOT" config user.name || whoami)" "$only")" \
            "${extra[@]}"
    )
}

cmd_deploy() {
    local env="${1:-}" tag="${2:-}" head
    require git docker ansible-playbook ansible-vault python3
    require_env "$env"
    load_local_config "$env"
    use_image "$env"
    head="$(head_version)"
    tag="${tag:-$head}"
    require_tag "$tag"
    only_services_json >/dev/null
    # Fail fast on the environment file when its password is available without a prompt
    # (otherwise the playbook validates it, before touching any server).
    [[ -f "$VAULT_DIR/vault-$env" ]] && env_check "$env"
    if image_exists "$tag"; then
        info "$IMAGE:$tag is already in the registry"
    elif [[ "$tag" == "$head" ]]; then
        build_and_push "$tag"
    else
        die "$IMAGE:$tag is not in the registry and is not the version of HEAD ($head): nothing to build it from"
    fi
    run_playbook deploy "$env" "$tag"
    info "Deployed $IMAGE:$tag to $env"
}

cmd_rollback() {
    local env="${1:-}" tag="${2:-}"
    [[ -n "$env" && -n "$tag" ]] || { usage >&2; exit 2; }
    require git docker ansible-playbook ansible-vault python3
    require_env "$env"
    load_local_config "$env"
    use_image "$env"
    require_tag "$tag"
    only_services_json >/dev/null
    image_exists "$tag" \
        || die "$IMAGE:$tag is not in the registry (or 'docker login ${IMAGE%%/*}' is missing): cannot roll back to it"
    [[ -f "$VAULT_DIR/vault-$env" ]] && env_check "$env"
    run_playbook rollback "$env" "$tag"
    info "Rolled $env back to $IMAGE:$tag"
}

main() {
    case "${1:-}" in
        "" | -h | --help | help) usage ;;
        version) require git; head_version ;;
        env) shift; cmd_env "$@" ;;
        rollback) shift; cmd_rollback "$@" ;;
        *) cmd_deploy "$@" ;;
    esac
}

main "$@"

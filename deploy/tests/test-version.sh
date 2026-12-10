#!/usr/bin/env bash
# Tests of `deploy.sh version` (image tag from git describe) in a throw-away repository.
set -Eeuo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(mktemp -d)"
trap 'rm -rf "$REPO"' EXIT
failures=0

cp "$HERE/../../deploy.sh" "$REPO/"
mkdir -p "$REPO/deploy/ansible/inventories/staging"
touch "$REPO/deploy/ansible/inventories/staging/hosts.yml"
export TTBT_VAULT_DIR="$REPO/.vault"   # never read the local config / vault passwords of this machine
git -C "$REPO" init -q
git -C "$REPO" -c user.name=t -c user.email=t@t commit -q --allow-empty -m one

expect() {
    local name="$1" expected="$2" actual
    actual="$("$REPO/deploy.sh" version)"
    if [[ "$actual" == "$expected" ]]; then echo "ok   $name: $actual"; else echo "FAIL $name: '$actual' != '$expected'"; failures=$((failures + 1)); fi
}
commit() { git -C "$REPO" -c user.name=t -c user.email=t@t commit -q --allow-empty -m "$1"; }
hash7() { git -C "$REPO" rev-parse --short=7 HEAD; }

expect "no tag" "$(hash7)"
git -C "$REPO" tag 0.1.0
expect "on a tag" "0.1.0"
commit two; commit three; commit four
expect "3 commits after a tag" "0.1.0-$(hash7)"
git -C "$REPO" tag -a v0.2.0 -m v0.2.0
expect "annotated v-prefixed tag" "0.2.0"
commit five
git -C "$REPO" tag release/0.3.0
expect "tag with a slash" "release-0.3.0"

usage_rc=0; "$REPO/deploy.sh" rollback staging >/dev/null 2>&1 || usage_rc=$?
if [[ $usage_rc -eq 2 ]]; then echo "ok   rollback without a tag: usage"; else echo "FAIL rollback without a tag: rc=$usage_rc"; failures=$((failures + 1)); fi
unknown_rc=0; "$REPO/deploy.sh" nowhere >/dev/null 2>&1 || unknown_rc=$?
if [[ $unknown_rc -ne 0 ]]; then echo "ok   unknown environment: rc=$unknown_rc"; else echo "FAIL unknown environment accepted"; failures=$((failures + 1)); fi

services_out="$(DEPLOY_SERVICES='Web;rm' "$REPO/deploy.sh" staging 2>&1)" && services_rc=0 || services_rc=$?
if [[ $services_rc -ne 0 && "$services_out" == *"DEPLOY_SERVICES"* ]]; then echo "ok   invalid DEPLOY_SERVICES refused"
elif [[ $services_rc -ne 0 && "$services_out" == *"is required but not installed"* ]]; then echo "skip invalid DEPLOY_SERVICES (deploy tools missing)"
else echo "FAIL invalid DEPLOY_SERVICES: rc=$services_rc $services_out"; failures=$((failures + 1)); fi

exit "$failures"

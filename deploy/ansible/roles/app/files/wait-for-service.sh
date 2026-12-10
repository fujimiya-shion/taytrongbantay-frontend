#!/bin/sh
# Wait until a Swarm service runs the expected image and its task is Running (= healthy: with a HEALTHCHECK,
# Swarm reports a task Running only once the container is healthy).
# Usage: wait-for-service.sh <service> <image:tag> <timeout_seconds>
# Exit 0 when ready, 1 on rollback / pause / repeated task failures / timeout.
set -eu

service="$1"
image="$2"
timeout="$3"
max_failures=3
deadline=$(( $(date +%s) + timeout ))

fail() {
    echo "$service: $*" >&2
    docker service ps --no-trunc --format '{{.Name}} {{.Image}} {{.CurrentState}} {{.Error}}' "$service" 2>/dev/null | head -n 10 >&2 || true
    exit 1
}

while :; do
    spec_image="$(docker service inspect --format '{{.Spec.TaskTemplate.ContainerSpec.Image}}' "$service" 2>/dev/null || true)"
    update_state="$(docker service inspect --format '{{if .UpdateStatus}}{{.UpdateStatus.State}}{{end}}' "$service" 2>/dev/null || true)"

    # The spec image is pinned by digest: <image:tag>@sha256:... A Swarm rollback (failure_action) puts the
    # previous image back in the spec, so a failed update ends here.
    case "$spec_image" in
        "$image" | "$image"@*) ;;
        "") fail "service not found" ;;
        *) fail "service runs '$spec_image', expected '$image' (Swarm state '$update_state')" ;;
    esac

    case "$update_state" in
        paused | rollback_paused) fail "update stopped, Swarm state '$update_state'" ;;
    esac

    failures="$(docker service ps --filter desired-state=shutdown --format '{{.Image}} {{.CurrentState}}' "$service" \
        | grep -E "^$image(@[^ ]+)? (Failed|Rejected)" | wc -l)"
    [ "$failures" -lt "$max_failures" ] || fail "$failures failed tasks on $image"

    running="$(docker service ps --filter desired-state=running --format '{{.Image}} {{.CurrentState}}' "$service" \
        | grep -E "^$image(@[^ ]+)? Running" | wc -l)"
    if [ "$running" -ge 1 ] && [ "$update_state" != "updating" ] && [ "$update_state" != "rollback_started" ]; then
        echo "$service: running $image"
        exit 0
    fi

    [ "$(date +%s)" -lt "$deadline" ] || fail "not running $image after ${timeout}s"
    sleep 3
done

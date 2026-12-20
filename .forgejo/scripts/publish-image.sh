#!/bin/sh
# Registry publish: pushes the built image as latest and as the commit tag, and prints its digest
#
# Inputs (environment): REGISTRY, IMAGE, COMMIT_SHA, REGISTRY_USERNAME, REGISTRY_TOKEN.
# The image must already be built and tagged as $IMAGE:$COMMIT_SHA and $IMAGE:latest.
set -eu

: "${REGISTRY:?REGISTRY is not set}"
: "${IMAGE:?IMAGE is not set}"
: "${COMMIT_SHA:?COMMIT_SHA is not set}"
: "${REGISTRY_USERNAME:?secret REGISTRY_USERNAME is not set}"
: "${REGISTRY_TOKEN:?secret REGISTRY_TOKEN is not set}"

work_dir=$(mktemp -d)
# The login lives in a throwaway Docker config that is deleted on exit
export DOCKER_CONFIG="$work_dir/docker"
trap 'rm -rf "$work_dir"' EXIT

printf '%s' "$REGISTRY_TOKEN" |
  docker login "$REGISTRY" --username "$REGISTRY_USERNAME" --password-stdin > /dev/null

# Prints the digest of the manifest the registry accepted for the given reference
push_and_read_digest() {
  log="$work_dir/push.log"
  if ! docker push "$1" > "$log" 2>&1; then
    cat "$log" >&2
    echo "Push of $1 failed" >&2
    exit 1
  fi
  digest=$(sed -n 's/.*digest: \(sha256:[0-9a-f]\{64\}\).*/\1/p' "$log" | tail -n 1)
  if [ -z "$digest" ]; then
    cat "$log" >&2
    echo "No digest reported for $1" >&2
    exit 1
  fi
  echo "$digest"
}

# latest goes first: the server webhook fires on the new commit tag and then pulls latest
latest_digest=$(push_and_read_digest "$IMAGE:latest")
commit_digest=$(push_and_read_digest "$IMAGE:$COMMIT_SHA")

if [ "$latest_digest" != "$commit_digest" ]; then
  echo "Tags point to different digests: latest=$latest_digest $COMMIT_SHA=$commit_digest" >&2
  exit 1
fi

# Read the manifest back by digest, so the result does not depend on the tags
docker buildx imagetools inspect "$IMAGE@$commit_digest" > /dev/null

echo "Pushed $IMAGE@$commit_digest (tags: latest, $COMMIT_SHA)"

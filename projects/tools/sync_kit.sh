#!/bin/bash
# Copy the shared kit and three.js into another project's page folder, so that page stands on its own.
#   sync_kit.sh ~/dspy-rag/docs
set -e; here="$(cd "$(dirname "$0")/../.." && pwd)"; to="$1"; [ -d "$to" ] || { echo "no such folder: $to"; exit 1; }
mkdir -p "$to/kit" "$to/vendor"
cp "$here"/projects/kit/* "$to/kit/"; cp "$here"/vendor/three.module.min.js "$here"/vendor/three.core.js "$here"/vendor/gsap.min.js "$here"/vendor/LICENSE-three.txt "$to/vendor/"
cp "$here"/assets/favicon.svg "$to/favicon.svg"; echo "kit copied to $to"

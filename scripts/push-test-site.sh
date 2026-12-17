#!/usr/bin/env bash
# Pushes dist/ to the gh-pages branch of the test repo, as one commit that replaces the last one,
# so the test repo's history never grows. The Deploy workflow runs it (docs/deployment.md).
# Needs TEST_SITE_DEPLOY_KEY (a deploy key with write access to the test repo only) and TEST_REPO (<owner>/<repo>-test).
set -euo pipefail

: "${TEST_SITE_DEPLOY_KEY:?Add TEST_SITE_DEPLOY_KEY to the test environment. See docs/deployment.md.}"
: "${TEST_REPO:?Set TEST_REPO to <owner>/<repo>-test.}"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
printf '%s\n' "$TEST_SITE_DEPLOY_KEY" > "$tmp/key"
chmod 600 "$tmp/key"
# GitHub's published SSH host key, so the push never trusts an unknown host.
echo "github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl" > "$tmp/known_hosts"
export GIT_SSH_COMMAND="ssh -l git -i $tmp/key -o IdentitiesOnly=yes -o UserKnownHostsFile=$tmp/known_hosts"

cd dist
touch .nojekyll
git init -q -b gh-pages
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add -A
git commit -q -m "Deploy ${GITHUB_SHA:-local build}"
git push -q --force "ssh://github.com/$TEST_REPO.git" gh-pages

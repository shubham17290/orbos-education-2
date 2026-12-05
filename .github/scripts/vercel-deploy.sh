#!/usr/bin/env bash
# Build and deploy the app to Vercel with the Vercel CLI.
#
#   .github/scripts/vercel-deploy.sh preview|production
#
# Required env:  VERCEL_TOKEN        Vercel access token (GitHub secret)
# Optional env:  VERCEL_PROJECT      Project name (default: orbos-education-2)
#                VERCEL_SCOPE        Team slug or ID, if not the token's default team
#                VERCEL_CLI_VERSION  Pinned CLI version (default below)
#
# The first run creates and links the Vercel project if it does not exist yet
# (`vercel link --yes`). The build runs here, in CI, from the exact commit that
# passed the checks (`vercel build` + `vercel deploy --prebuilt`).
#
# Writes `url=<deployment URL>` to $GITHUB_OUTPUT when running in Actions.
set -euo pipefail

target="${1:-}"
if [[ "$target" != "preview" && "$target" != "production" ]]; then
  echo "usage: $0 preview|production" >&2
  exit 2
fi
: "${VERCEL_TOKEN:?VERCEL_TOKEN is not set}"

project="${VERCEL_PROJECT:-orbos-education-2}"
cli_version="${VERCEL_CLI_VERSION:-68.6.0}"

auth=(--token "$VERCEL_TOKEN")
if [[ -n "${VERCEL_SCOPE:-}" ]]; then
  auth+=(--scope "$VERCEL_SCOPE")
fi

prod=()
if [[ "$target" == "production" ]]; then
  prod=(--prod)
fi

export VERCEL_TELEMETRY_DISABLED=1
npm install --global --no-audit --no-fund "vercel@${cli_version}" >/dev/null
vercel --version

echo "::group::Link Vercel project '${project}'"
vercel link --yes --project "$project" "${auth[@]}"
echo "::endgroup::"

echo "::group::Pull ${target} settings and environment variables"
vercel pull --yes --environment "$target" "${auth[@]}"
echo "::endgroup::"

echo "::group::Build (${target})"
vercel build "${prod[@]}" "${auth[@]}"
echo "::endgroup::"

echo "::group::Deploy (${target})"
url="$(vercel deploy --prebuilt "${prod[@]}" "${auth[@]}" \
  --meta "githubCommitSha=${GITHUB_SHA:-unknown}" \
  --meta "githubRunId=${GITHUB_RUN_ID:-local}")"
echo "::endgroup::"

if [[ ! "$url" =~ ^https:// ]]; then
  echo "::error::Vercel did not return a deployment URL (got: '${url}')" >&2
  exit 1
fi
echo "Deployed ${target}: ${url}"

# Unique deployment URLs sit behind Vercel's default Deployment Protection
# (sign-in required). For production, report the public production alias
# (e.g. https://<project>.vercel.app) instead, so links and smoke tests work.
public_url="$url"
if [[ "$target" == "production" ]]; then
  org_id="$(node -p "require('./.vercel/project.json').orgId")"
  query=""
  if [[ "$org_id" == team_* ]]; then
    query="?teamId=${org_id}"
  fi
  alias_host="$(
    curl -fsS --max-time 20 -H "Authorization: Bearer ${VERCEL_TOKEN}" \
      "https://api.vercel.com/v13/deployments/${url#https://}${query}" |
      node -e '
        let raw = "";
        process.stdin.on("data", (c) => (raw += c)).on("end", () => {
          const aliases = (JSON.parse(raw).alias ?? []).filter((a) => !a.includes("-git-"));
          aliases.sort((a, b) => a.length - b.length); // shortest = the project domain
          process.stdout.write(aliases[0] ?? "");
        });
      '
  )" || alias_host=""
  if [[ -n "$alias_host" ]]; then
    public_url="https://${alias_host}"
    echo "Production alias: ${public_url}"
  else
    echo "::warning::Could not resolve the production alias; using the deployment URL."
  fi
fi

if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "url=${public_url}" >> "$GITHUB_OUTPUT"
  echo "deployment_url=${url}" >> "$GITHUB_OUTPUT"
fi

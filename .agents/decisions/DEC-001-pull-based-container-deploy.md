---
tipo: decision
id: DEC-001
projeto: landing-page-jtt
status: accepted
data: 2026-12-11
tags: [decision]
---
# DEC-001 | Pull-based container deploy

## Context

The site moves from Hostinger to the company server (owner decision, 2026-12-11). The Forgejo runner is isolated from the services on that server.

## Decision

Forgejo Actions builds a container image on `main` and pushes it to the Forgejo container registry, first as `latest` and then as the unique commit tag. The new commit tag creates a new package version, which fires an owner-level Forgejo webhook (event `package`) that triggers the server. The server pulls the image when the webhook arrives and does not poll the registry. The runner has no access to the server.

## Consequences

- The image is the deploy artifact, tagged with the commit SHA and `latest`. A rollback runs a previous SHA.
- Every publish must create a new package version, so the commit tag stays unique. Pushing only `latest` again would not create a version and would not trigger the webhook.
- The workflow prints the pushed digest, and the image runs as uid 2200 on a read-only root, as the server compose expects.
- Application variables (`GMAIL_USER`, `GMAIL_APP_PASSWORD`) are set on the server at runtime, never at build time.
- The runner needs a Docker daemon and a network route to the registry.
- Vercel Web Analytics and Speed Insights are removed: their scripts are only served by Vercel.

## Alternatives considered

- Push from the runner to the server: rejected, it gives CI access to the server.
- Keep Hostinger: rejected by the owner.
- Server polling the registry: rejected, the webhook triggers it.

## Related

- [Deploy workflow](../../.forgejo/workflows/deploy.yml)
- [Security rule](../rules/security.md)

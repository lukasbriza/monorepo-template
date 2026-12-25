---
name: deploy-k8s
description: Use when adding Kubernetes (k3s + Helm + ArgoCD) deployment to an app in a monorepo scaffolded from monorepo-template — creating apps/<name>/k8s/chart, a GHCR build-push or deploy-only GitHub workflow, Infisical secrets wiring, an Ingress/TLS host, an ArgoCD Application manifest for hand-off, keeping an app scaled to zero, or when asked to "deploy to k8s", "add helm chart", "release image", "scale to zero", "homeport".
---

# Deploy an app to a k3s cluster (Helm + ArgoCD)

This works in any repo scaffolded from monorepo-template. You see only this repo. The cluster and the GitOps repo with the ArgoCD `Application` manifests are managed elsewhere and are **not visible to you**. Don't search for them and don't guess their contents. Everything you need is in this skill and in [references/templates.md](references/templates.md).

## Cluster facts

These are the defaults for the homeport cluster. Values in the project's `CLAUDE.md` win. Each template placeholder maps to a row here.

| Fact | Placeholder | Default |
|---|---|---|
| Cluster | — | single-node k3s, Helm charts, GitOps via ArgoCD app-of-apps: new Application file in GitOps repo picked up on push, no `kubectl apply` |
| Ingress | — | Traefik, `ingressClassName: traefik` |
| Storage | — | StorageClass `local-path`, reclaim policy `Delete` |
| TLS | — | CronJob `cert-renewal` in namespace `cert-renewal` writes Secret `<name>-tls` |
| Registry | `<registry>` | `ghcr.io/lukasbriza`. No pull secret in cluster, so packages must be Public |
| Secrets | `<infisical-auth>`, `<infisical-auth-ns>` | Infisical Kubernetes Operator, auth ref `homeport-infisical-auth` in `infisical-system` |
| Infisical | `<infisical-env>` | project "Homeport", environment `prod`, one folder per app: `/<name>` |
| ArgoCD | `<argocd-server>` | `argocd.lukasbriza.eu` (gRPC-web), token in GitHub secret `ARGOCD_AUTH_TOKEN` |
| Git | `<repo-url>`, `<branch>` | read from repo: `git remote get-url origin`, default branch from `git symbolic-ref refs/remotes/origin/HEAD` |
| Namespace | — | `<name>`, created by ArgoCD (`CreateNamespace=true`) |
| Scale to zero | — | KEDA + HTTP Add-on in namespace `keda`. Interceptor Service `keda-add-ons-http-interceptor-proxy:8080`, external scaler `keda-add-ons-http-external-scaler.keda:9090`. Traefik allows `ExternalName` Services. ConfigMap `coldstart-page` (key `index.html`) must exist in app namespace: user adds namespace to cold-start page chart in cluster repo |

## App types

Pick one before you write anything. It decides the image and the workflow.

| Type | When | Image build | Workflow |
|---|---|---|---|
| Turbo app | source in `apps/<name>`, part of pnpm workspace | context `.` (repo root, `turbo prune` needs workspace), Dockerfile from `docker/` | `<name>-build-push.yml` |
| Local Dockerfile | upstream image extended or re-tagged, or standalone package outside workspace | context `apps/<name>`, `apps/<name>/Dockerfile` | `<name>-build-push.yml` |
| Upstream image | third-party image unmodified | none, `values.yaml` points at image | `<name>-deploy.yml` (sync only) |

Shared Dockerfiles for a turbo app:

| App | Dockerfile |
|---|---|
| Next.js | `docker/nextjs/Dockerfile` |
| NestJS / Node server | `docker/node/Dockerfile` |
| NestJS with Prisma 7 | `docker/node/prisma/Dockerfile` |
| Static SPA, Storybook, mobile | none shared — ask user |

Before you write the workflow, read the header of the chosen Dockerfile for its build args (`APP`, `PORT`, …) and default command. Build the image locally once before the first tag. Prisma migrations in the cluster (init container or Job) are not covered here: decide per app and record the choice in the project's `CLAUDE.md`.

## What lives where

| Place | Content | Who creates it |
|---|---|---|
| `apps/<name>/k8s/chart/` | Helm chart | you |
| `.github/workflows/<name>-build-push.yml` or `<name>-deploy.yml` | release on `<name>-v*` tag, ends with ArgoCD sync | you |
| GitOps repo: `<name>.yaml` among Application manifests | ArgoCD `Application` | **user**, from manifest you print |
| Infisical `<infisical-env>` `/<name>` | real secrets | **user** |
| Cluster repo: cold-start page chart values | app namespace for `coldstart-page` (on-demand scale to zero only) | **user** |

Never create ArgoCD or cluster resources in this repo.

## Procedure

1. **Gather inputs.** Ask for whatever is missing: app name, app type, container port, health endpoint path, hostname, stateful or not, env vars (split into secret and non-secret), and whether the app starts scaled to zero (see "Scale to zero").
   Resolve the cluster facts from the project's `CLAUDE.md` first, then from the defaults.
2. **Chart.** Create `apps/<name>/k8s/chart/` from the templates. Use `{{ .Release.Name }}` for resource names. Always set `enableServiceLinks: false`. Drop the PVC files if the app is stateless.
3. **Values.** `values.yaml` has safe defaults and no secrets. `values-prod.yaml` (hostname, Infisical `projectId`) is committed too. Ask the user for the Infisical project ID.
4. **Secrets.** Add `infisical-static-secret.yaml` behind `infisical.enabled`. Output the list of Infisical keys that the user must create under `/<name>`.
5. **Workflow.** Use the build-push template for a turbo app or a local Dockerfile, and the deploy template for an upstream image.
6. **Hand-off.** Print the ArgoCD `Application` manifest for the user to add to the GitOps repo. State plainly that this step is theirs and that it blocks the first deploy.
7. **First release (user runs):**
   ```bash
   git tag <name>-v0.1.0 && git push origin <name>-v0.1.0
   ```
   For a built image, set the new GHCR package to **Public**, because the first push creates it private. Then trigger the certificate issuance and verify it (default TLS setup):
   ```bash
   kubectl create job --from=cronjob/cert-renewal -n cert-renewal cert-renewal-manual
   kubectl get secret <name>-tls -n <name>
   curl -v https://<hostname>
   ```

## Releasing later

- **Built image:** `git tag <name>-v<version> && git push origin <name>-v<version>`. The workflow builds and pushes the image, writes the new tag into `values.yaml`, commits to `<branch>` and syncs ArgoCD.
- **Upstream image:** bump `image.tag` in `values.yaml` by hand and push, then push a new `<name>-v*` tag. The tag is only a deploy signal.

## Scale to zero

There are two modes. Ask the user which one to use; never choose silently.

| Mode | Behaviour | Use when |
|---|---|---|
| Fixed zero | `replicas: 0` in git. Nothing wakes app. | App deployed but must not run yet. |
| On demand (KEDA) | First request starts pod. Stops after idle period. | Low-traffic app, several-second delay on first request fine. |

The procedure for both modes (values, switch, wake up, KEDA templates, rules) is in [references/scale-to-zero.md](references/scale-to-zero.md). Record the chosen mode in the app's `CLAUDE.md`, with how to wake or test it.

## Gotchas

- **`enableServiceLinks: false`.** A Service named `foo` makes the kubelet inject `FOO_PORT=tcp://…`, and an app that reads `FOO_PORT` as a number crashes. Fix it with this flag; don't rename the Service.
- **Hostname conflict.** Before the cutover, another Ingress in any namespace may still serve the host. Two Ingresses for one host break TLS and routing. Ask the user to run `kubectl get ingress -A | grep <hostname>` and remove the old one.
- **Host header validation.** An HTTP probe sends the pod IP as `Host`. When the app allows only its public hostname, use a `tcpSocket` probe.
- **PVC.** Every standalone PVC needs `helm.sh/resource-policy: keep`.
- **Data migration.** When the app already runs elsewhere, move files or SQLite with `rsync` into the PV host path, and move Postgres or MariaDB with a dump and restore. Never copy a database data directory.
- **Replicas.** Keep `replicas: 1` for stateful apps on a `ReadWriteOnce` PVC. `0` is allowed only for scale to zero, and `2` or more never.
- **YAML comments** are technical only: no migration phases, task numbers or process narrative.
- **Commits:** Conventional Commits, e.g. `feat(<name>): add helm chart`.

## Do not

- Look for or reference files in other repos, or name another project's app as an example to copy.
- Put real credentials in `values*.yaml`.
- Add `syncPolicy.automated` to the hand-off manifest. The user enables it after one manual sync works.
- Edit this skill in a scaffolded copy. Edit it in the template, then run `sync-template`.
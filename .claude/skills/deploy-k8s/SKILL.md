---
name: deploy-k8s
description: Use when adding Kubernetes (k3s + Helm + ArgoCD) deployment to an app in a monorepo scaffolded from monorepo-template — creating apps/<name>/k8s/chart, a GHCR build-push or deploy-only GitHub workflow, Infisical secrets wiring, an Ingress/TLS host, an ArgoCD Application manifest for hand-off, keeping an app scaled to zero, or when asked to "deploy to k8s", "add helm chart", "release image", "scale to zero", "homeport".
---

# Deploy an app to a k3s cluster (Helm + ArgoCD)

Works in any repo scaffolded from monorepo-template. You see only this repo. Cluster + GitOps repo holding ArgoCD `Application` manifests managed elsewhere, **not visible to you**. No search for them, no guess contents. All needed info in this skill + [references/templates.md](references/templates.md).

## Cluster facts

Defaults for homeport cluster. Project `CLAUDE.md` values win. Each template placeholder maps to row here.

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

Pick one before writing anything. Decides image + workflow.

| Type | When | Image build | Workflow |
|---|---|---|---|
| Turbo app | source in `apps/<name>`, part of pnpm workspace | context `.` (repo root, `turbo prune` needs workspace), Dockerfile from `docker/` | `<name>-build-push.yml` |
| Local Dockerfile | upstream image extended or re-tagged, or standalone package outside workspace | context `apps/<name>`, `apps/<name>/Dockerfile` | `<name>-build-push.yml` |
| Upstream image | third-party image unmodified | none, `values.yaml` points at image | `<name>-deploy.yml` (sync only) |

Shared Dockerfiles for turbo app:

| App | Dockerfile |
|---|---|
| Next.js | `docker/nextjs/Dockerfile` |
| NestJS / Node server | `docker/node/Dockerfile` |
| NestJS with Prisma 7 | `docker/node/prisma/Dockerfile` |
| Static SPA, Storybook, mobile | none shared — ask user |

Read chosen Dockerfile header for build args (`APP`, `PORT`, …) + default command before writing workflow. Build image locally once before first tag. Prisma migrations in cluster (init container or Job) not covered: decide per app, record choice in project `CLAUDE.md`.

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

1. **Gather inputs.** If missing, ask: app name, app type, container port, health endpoint path, hostname, stateful or not, env vars (split secret / non-secret), whether app starts scaled to zero (see "Scale to zero").
   Resolve cluster facts: project `CLAUDE.md` first, then defaults.
2. **Chart.** Create `apps/<name>/k8s/chart/` from templates. Use `{{ .Release.Name }}` for resource names. Always set `enableServiceLinks: false`. Drop PVC files if stateless.
3. **Values.** `values.yaml` has safe defaults, no secrets. `values-prod.yaml` (hostname, Infisical `projectId`) committed too. Ask user for Infisical project ID.
4. **Secrets.** Add `infisical-static-secret.yaml` behind `infisical.enabled`. Output list of Infisical keys user must create under `/<name>`.
5. **Workflow.** Build-push template for turbo app or local Dockerfile, deploy template for upstream image.
6. **Hand-off.** Print ArgoCD `Application` manifest for user to add to GitOps repo. State plainly: step is theirs, blocks first deploy.
7. **First release (user runs):**
   ```bash
   git tag <name>-v0.1.0 && git push origin <name>-v0.1.0
   ```
   Built image: set new GHCR package to **Public** — first push creates it private. Then trigger cert issuance + verify (default TLS setup):
   ```bash
   kubectl create job --from=cronjob/cert-renewal -n cert-renewal cert-renewal-manual
   kubectl get secret <name>-tls -n <name>
   curl -v https://<hostname>
   ```

## Releasing later

- **Built image:** `git tag <name>-v<version> && git push origin <name>-v<version>`. Workflow builds, pushes, writes new tag into `values.yaml`, commits to `<branch>`, syncs ArgoCD.
- **Upstream image:** bump `image.tag` in `values.yaml` by hand, push, then push new `<name>-v*` tag. Tag = deploy signal only.

## Scale to zero

Two modes. Ask user which. Never choose silently.

| Mode | Behaviour | Use when |
|---|---|---|
| Fixed zero | `replicas: 0` in git. Nothing wakes app. | App deployed but must not run yet. |
| On demand (KEDA) | First request starts pod. Stops after idle period. | Low-traffic app, several-second delay on first request fine. |

### Fixed zero

- **Values.** Every chart workload reads replica count from values: `replicas` for app, `<component>.replicas` for each database or cache (e.g. `postgres.replicas`). Never hardcode replica count in template.
- **Switch.** Set values to `0` in `values-prod.yaml`. Keep `values.yaml` at `1`.
- **Not `kubectl scale`.** Next sync resets it; automated sync with `selfHeal` reverts at once. Change value in git.
- **Wake up.** Set values back to `1` in `values-prod.yaml`, push to `<branch>`, then sync: push `<name>-v*` tag or run workflow with `workflow_dispatch`.
- PVCs stay at zero replicas, data survives. Init containers (e.g. migrations) run on pod start, so not at zero. Traefik answers 503 while no pod runs.

### On demand (KEDA HTTP Add-on)

Templates: [references/templates.md](references/templates.md), section "Scale to zero on demand".

How it works: Ingress backend = `ExternalName` Service in app namespace, resolves to interceptor proxy in `keda`. `InterceptorRoute` names host, target Service, scaling metric. `ScaledObject` scales app Deployment between `minReplicas` (0) and `maxReplicas`. Interceptor holds first request while pod starts, shows cold-start page meanwhile.

1. Add `scaleToZero` block to `values.yaml` with `enabled: false`.
2. Add `templates/keda-proxy.yaml`, `templates/scaletozero.yaml` + `scaleToZero.enabled` branch in `templates/ingress.yaml`.
3. `ingress.enabled: true` + `ingress.host` required: `InterceptorRoute` matches on host.
4. Hand-off, besides Application manifest: user adds app namespace to cold-start page chart in cluster repo, upgrades that release. Without it, route falls back to KEDA plain placeholder.
5. First sync with `enabled: false`. Set `scaleToZero.enabled: true` in `values-prod.yaml` only after app works.
6. Verify (user runs): after cooldown `kubectl get deploy -n <name>` shows `0/0`. Request to hostname wakes it.

Rules:

- KEDA scales only app Deployment. Database, cache, other chart workloads keep running. Don't set those to `0` — app could not start.
- Init containers (migrations) run every wake. Cold start longer.
- Not fit: apps that must open instantly, apps with long-lived connections (SSE, websockets) never looking idle, apps other apps depend on (identity provider).
- Keep `replicas: 1` in values. KEDA overrides at runtime. Sync sets it to `1` again until cooldown passes, so every release wakes app. Keep automated sync off.
- Use `InterceptorRoute` + `ScaledObject`. Older `HTTPScaledObject` deprecated. API changes fast: tell user recheck HTTP Add-on docs when copying.

Record chosen mode in app `CLAUDE.md`, with how to wake or test it.

## Gotchas

- **`enableServiceLinks: false`.** Service named `foo` makes kubelet inject `FOO_PORT=tcp://…`. Apps reading `FOO_PORT` as number crash. Fix with this flag, don't rename Service.
- **Hostname conflict.** Before cutover, another Ingress in any namespace may still serve host. Two Ingresses for one host break TLS + routing. Ask user to run `kubectl get ingress -A | grep <hostname>`, remove old one.
- **Host header validation.** HTTP probe sends pod IP as `Host`. When app allows only public hostname, use `tcpSocket` probe.
- **PVC.** Every standalone PVC needs `helm.sh/resource-policy: keep`.
- **Data migration.** App already runs elsewhere: files or SQLite → `rsync` into PV host path; Postgres or MariaDB → dump + restore. Never copy database data directory.
- **Replicas.** Keep `replicas: 1` for stateful apps on `ReadWriteOnce` PVC. `0` allowed only for scale to zero, never `2`+.
- **YAML comments** technical only. No migration phases, task numbers, process narrative.
- **Commits:** Conventional Commits, e.g. `feat(<name>): add helm chart`.

## Do not

- Look for or reference files in other repos, or name another project's app as example to copy.
- Put real credentials in `values*.yaml`.
- Add `syncPolicy.automated` to hand-off manifest. User enables it after one manual sync works.
- Edit this skill in scaffolded copy. Edit in template, then run `sync-template`.
# ADR 0001: Require an existing container engine

## Status

Accepted

## Date

2026-12-04

## Context

Dokinux v0.1 is a lightweight native Linux client for routine container, image, volume, and BuildKit work. Shipping a daemon, Linux VM, LinuxKit, Kubernetes, or a privileged setup service would turn the application into a runtime distribution. That would add lifecycle, update, vulnerability-response, networking, storage, and host-integration responsibilities unrelated to the client’s primary goal.

Access to a Docker daemon is highly privileged. Docker’s security guidance says daemon control must be limited to trusted users and that client credentials capable of controlling a daemon should be protected like a root password. Hiding engine installation or privilege changes behind the GUI would make that boundary harder to understand and audit.

## Decision

Dokinux v0.1 requires an engine that the user or system administrator has already installed and configured.

The application will:

- discover and connect to eligible local endpoints and Docker contexts;
- explain socket-not-found, permission-denied, timeout, unsupported-endpoint, API, and disconnected states separately;
- show copyable, distribution-appropriate remediation guidance;
- display an explicit first-run warning that access to the engine socket grants broad host control; and
- package only the Dokinux application and its declared UI/runtime dependencies.

The application will not:

- bundle, install, start, stop, or update `dockerd`, containerd, BuildKit, a VM, LinuxKit, or Kubernetes;
- run `sudo`, `pkexec`, `usermod`, or systemd-management commands;
- change socket ownership or permissions;
- silently install or pull privileged helper software; or
- claim to replace Docker Desktop’s runtime layer.

Buildx remains an external runtime prerequisite for Builds features. Its absence degrades that area rather than triggering installation.

## Consequences

- Packages stay smaller and Dokinux does not assume ownership of daemon security updates.
- Users must provision a compatible engine and grant their account access before Dokinux can work.
- Onboarding and diagnostics are release-critical product features, not optional documentation.
- Dokinux can run against local rootful Docker, rootless Docker, or Docker Desktop for Linux without coupling its release cycle to an embedded engine.
- Some prospective users will prefer an all-in-one runtime and are outside the v0.1 target.

## Alternatives rejected

- **Bundle Docker Engine and BuildKit:** rejected because Dokinux would become responsible for privileged installation, upgrades, storage migration, and security response.
- **Bundle a managed VM:** rejected because it duplicates Docker Desktop/Colima responsibilities and conflicts with the Linux-native lightweight goal.
- **Install or repair the daemon on demand:** rejected because GUI-triggered privilege escalation obscures user intent and creates distro-specific failure and security paths.
- **Run Dokinux itself as root:** rejected because reading daemon-controlled data and rendering a desktop UI with elevated privileges unnecessarily expands impact.

## Verification notes

- Packaging checks must show no Docker daemon, Buildx binary, VM image, or privileged setup script in `.deb`, `.rpm`, or `.AppImage` artifacts.
- With no socket, onboarding must report “not found”; with an inaccessible socket, it must report “permission denied.” Neither path may invoke a privileged command.
- Diagnostics must report engine availability without exporting context certificates, environment secrets, container configuration, or unredacted user-specific/security-sensitive host paths. Generalized system paths and a deliberately sanitized Docker executable path may be shown when needed for remediation, with home-directory/user components removed or replaced.
- Linux package smoke tests must provision the engine independently before launching Dokinux.

## References

- [Docker daemon attack-surface guidance](https://docs.docker.com/engine/security/protect-access/)
- [Docker Engine rootless mode](https://docs.docker.com/engine/security/rootless/)
- [Docker contexts](https://docs.docker.com/engine/manage-resources/contexts/)
- [Tauri Linux prerequisites](https://v2.tauri.app/start/prerequisites/)
- [Implementation plan: product boundary and Phase 0](../../plans/dokinux-v0.1-implementation-plan.md#phase-0--documentation-discovery-repo-survey-và-architecture-decisions)

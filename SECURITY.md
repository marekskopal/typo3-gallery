# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 1.x     | ✅        |
| < 1.0   | ❌ — please upgrade |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report them privately via [GitHub Security Advisories](https://github.com/marekskopal/typo3-gallery/security/advisories/new)
or by email to **skopal.marek@gmail.com** with a description of the issue, steps to
reproduce, and the affected version.

You can expect an initial response within a few days. Once a fix is available it is
released as a patch version, and the advisory is published after users have had a
reasonable window to update.

## Scope Notes

- The frontend plugin renders album records and their FAL images. Anything that exposes
  hidden, deleted, access-restricted or other-language records, or lets request arguments
  influence queries beyond the configured sorting whitelist, is in scope.
- The lightbox script builds its DOM from attributes of the gallery markup. Script injection
  through captions, URLs or options is in scope.
- Vulnerabilities in TYPO3 core should be reported to the
  [TYPO3 Security Team](https://typo3.org/community/teams/security).

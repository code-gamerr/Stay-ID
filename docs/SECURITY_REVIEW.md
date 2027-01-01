# Stay-ID defensive security review

25 December 2026 · Local working tree and locally built artifacts

## Remediation results

The repository and local build have been updated. Keep public release on hold until the operator completes the credential and signing steps below.

| Verification | Result |
| --- | --- |
| npm audit, full and production only | Zero reported advisories in both the root and mobile trees after updates |
| Workspace | Build, lint, Prisma validation, backend and mobile type checks passed |
| Automated tests | 31 Jest tests and 10 PostgreSQL integration tests passed |
| Production template | Demo seeding off, bootstrap passwords removed, no development payment credentials |
| Release checks | Missing live Razorpay ID and secret correctly prevent production approval |
| Mobile | Expo Android backup disabled and confirmed by manifest introspection. EAS production uses remote credentials. No new signed APK was produced. |

### Release steps requiring external access

1. Supply live Razorpay credentials privately in the deployment environment. Set a separate webhook secret for webhook delivery. Validate with `npm run prod:check` against a protected local configuration. Never commit credentials.
2. Confirm whether an existing production database has ever been seeded using shared credentials. If so, reset the affected account, revoke existing sessions and remove any unintended demo account after reviewing its data. The local changes do not alter a remote database.
3. Authenticate to Expo and confirm the existing EAS project and certificate before building. See [Android releases](../mobile/README.md#android-releases). Both old APKs are development artifacts. Their public copies were removed and the previous Azure archive was retired. Keep the website download URL unset until a signed release has been verified.
4. Rebuild the Azure package from the reviewed tree before deployment. Verify the deployment separately. Local test results do not certify an installed production release.

### Maintenance

The root pins the patched Prisma transitive dependencies `deepmerge-ts` and `effect`. The mobile workspace pins the Metro family to the patched version used by Expo. Review the overrides on the next major upgrade and rerun the audits, builds and integration checks. CI blocks high and critical npm findings.

## Original review before remediation

### Initial release checks

| Priority | Evidence | Required follow-up |
| --- | --- | --- |
| Before seeding | The local production and development files contain identical values for SEED_ADMIN_PASSWORD. Demo seeding is enabled in the production file. The admin seed independently updates an existing account password in stayid-backend/prisma/seed.ts. | Disable demo seeding. Remove bootstrap credentials after provisioning. If the seed ran against a deployed database, rotate that administrator password in the account system and revoke existing sessions. Changing the file alone does not rotate an account. |
| Before Android distribution | Android apksig verified both local artifacts, mobile/stayid.apk and mobile/StayID-1.0.6.apk. Both signers identify as Android Debug. The local native release build also selects signingConfigs.debug. | Configure protected release signing in the build pipeline. Verify the final signing identity and plan the update path for installed builds before replacing a signing key. |
| Before accepting live payments | Both local production validators passed with warnings. Razorpay is configured with a test key and the same secret appears in development. | Keep test and live credentials separate. Provision the live secret through deployment secret management when ready for live transactions. Check webhook and payment behavior in staging. |
| Before release | npm flagged critical packages in both dependency trees even with development dependencies omitted. | Update compatible parent dependencies in a branch, inspect lockfile changes, rebuild and rerun both audits. Check the actual shipped dependency graph before assessing exposure. |

### Original npm lockfile audit

| Scope | Critical | High | Moderate | Low | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Root including development | 6 | 22 | 16 | 1 | 45 |
| Root omitting development | 1 | 16 | 5 | 0 | 22 |
| Mobile including development | 2 | 17 | 11 | 0 | 30 |
| Mobile omitting development | 2 | 16 | 10 | 0 | 28 |

Root includes the API and both web workspaces. The two views overlap. These are affected package entries, not unique advisories or proof of reachable code. Expo tooling can appear in the mobile dependency tree without shipping in the APK.

- Root critical packages with development omitted include proxy-addr. The full tree additionally flags concurrently, cross-spawn, handlebars, shell-quote and vite.
- Mobile critical packages in both views include cross-spawn and shell-quote.
- All 926 root and 603 mobile resolved non-link lockfile records examined used HTTPS and contained integrity metadata. This check inspected metadata only.

Reproduce inside the root and then inside mobile using `npm audit --package-lock-only --ignore-scripts` and `npm audit --package-lock-only --ignore-scripts --omit=dev`. Results may change with registry data.

### Original evidence

- All 20 Jest tests passed with open-handle detection. Three guard tests cover public routes, authenticated subjects and requiring every declared permission. This does not establish authorization coverage for every endpoint.
- Workspace lint and mobile TypeScript checks completed without reported errors.
- The local API health response included CSP, nosniff, frame, referrer and permissions headers. This observation applies only to that local response.
- The local production file had Swagger and the admin database browser disabled. Mobile refresh-token storage uses Expo SecureStore. The local Android source manifest enables backup. Check the merged release manifest and its data-exclusion rules before distribution.
- Git ignores the local environment and credential files checked. A limited scan of 552 workspace text files and 15 built web text files found no exact matches for eight selected production values or tested credential patterns. Binary files, files over 15 MB, ignored files outside the selected bundles and Git history were outside that scan.
- The inspected deployment ZIP had no matching environment, key or upload filenames. This filename check does not verify archive contents.

## Scope limits

No intrusive testing, live payment requests, credential guessing, production access, full Git-history scanning or independent review of deployed infrastructure was performed. This report does not certify the application as secure.

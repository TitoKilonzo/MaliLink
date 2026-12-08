# Production security checklist

- [ ] Replace all development secrets.
- [ ] Set exact CORS origins.
- [ ] Enforce MFA for privileged roles.
- [ ] Configure email and phone verification.
- [ ] Add identity provider integration and review false-positive handling.
- [ ] Add private object storage and signed document access.
- [ ] Add malware scanning for uploads.
- [ ] Add audit event coverage for all sensitive actions.
- [ ] Configure rate limits by route and identity.
- [ ] Add CSRF protection if cookie-authenticated sessions are introduced.
- [ ] Configure Sentry and alert routing.
- [ ] Configure database backups and test restore.
- [ ] Conduct dependency, SAST, DAST and penetration testing.
- [ ] Review data retention and deletion workflows.
- [ ] Complete DPIA and applicable ODPC obligations.
- [ ] Obtain legal approval for estate agency and professional workflows.
- [ ] Obtain written payment and escrow partner approvals.
- [ ] Keep live payment initiation disabled until approved.

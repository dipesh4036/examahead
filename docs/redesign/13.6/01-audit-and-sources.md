# Phase 13.6 — Audit & Source Failure Investigation

- Audited `77` database records (`70` recruitment candidates, `7` non-recruitment notices; `38` attached PDF references; `status` previously `12 open`, `58 NULL`).
- **`GPRB` (`https://lrdgujarat2021.in`):** Fails TLS handshake with expired SSL certificate (`SSL certificate problem: certificate has expired`). TLS validation intentionally preserved.
- **`MUNICIPAL` (`https://ahmedabadcity.gov.in`):** Returns HTTP 200 HTML (`143KB`), but no recruitment links matched current advertisement patterns (`AD_NO_REGEX` / boilerplate filter).

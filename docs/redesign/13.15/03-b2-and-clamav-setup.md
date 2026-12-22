# 13.15 — Backblaze B2 Verification, CORS/Lifecycle Setup, and ClamAV Architecture

## 1. Live Backblaze B2 Verification Results

Live probe executed against Backblaze B2 S3-compatible endpoint `s3.eu-central-003.backblazeb2.com` (region `eu-central-003`) using a unique probe key that was deleted immediately after verification.

| Check | Result | Notes |
| --- | --- | --- |
| Presigned `PUT` | HTTP `200` | Direct browser-style upload succeeded |
| Signed `GET` pinned to immutable `versionId` | HTTP `200`, bytes matched `true` | Returned `versionId` pinned and verified |
| Unauthorized unsigned `GET` | HTTP `401` | Private bucket access confirmed |
| Automatic versioned cleanup (`deleteAllVersionsOfKey` + `verifyAllVersionsAbsent`) | `true` | All probe object versions removed and verified absent |
| `GetBucketCorsCommand` | `corsConfigured: false` | `The CORS configuration does not exist` — owner action required before enabling browser uploads |

> **Security note:** Never commit or print `B2_KEY_ID` or `B2_APPLICATION_KEY`. Configure them only in environment variables / deployment secrets.

---

## 2. Owner B2 CORS & Lifecycle Steps

### 2.1 S3-Compatible CORS Configuration

Because `GetBucketCorsCommand` returned `corsConfigured: false` (`The CORS configuration does not exist`), browser-direct presigned `PUT` uploads from `examahead.in` and `localhost:3000` will be blocked by CORS until the bucket's S3-compatible CORS rule is applied.

Apply the following exact S3-compatible CORS rule JSON to the bucket:

```json
{
  "CORSRules": [
    {
      "AllowedOrigins": [
        "https://examahead.in",
        "http://localhost:3000"
      ],
      "AllowedMethods": [
        "PUT",
        "HEAD"
      ],
      "AllowedHeaders": [
        "content-type",
        "content-length"
      ],
      "MaxAgeSeconds": 3600
    }
  ]
}
```

#### Applying via AWS CLI (S3-Compatible API)

Save the JSON above as `b2-cors.json`, then run using your B2 credentials in the environment (do not inline secrets in shell history or docs):

```bash
aws s3api put-bucket-cors \
  --bucket "<B2_BUCKET_NAME>" \
  --cors-configuration file://b2-cors.json \
  --endpoint-url "https://s3.eu-central-003.backblazeb2.com" \
  --region "eu-central-003"
```

Verify the configuration:

```bash
aws s3api get-bucket-cors \
  --bucket "<B2_BUCKET_NAME>" \
  --endpoint-url "https://s3.eu-central-003.backblazeb2.com" \
  --region "eu-central-003"
```

### 2.2 Recommended B2 Bucket Lifecycle Rules

1. **Abort incomplete multipart uploads:** Configure a lifecycle rule to abort/delete incomplete multipart uploads after `1` day so failed or abandoned uploads do not incur storage charges.
2. **Keep only current versions or expire non-current versions:** Since uploads are pinned by immutable `versionId` and deleted explicitly via `deleteAllVersionsOfKey`, configure a lifecycle rule to hide/delete non-current (replaced/deleted) object versions after `1`–`7` days as a safety net against orphaned versions.
3. **Private bucket enforcement:** Keep the bucket private (`All Private` in Backblaze B2) so unsigned `GET` requests continue to return HTTP `401`.

---

## 3. ClamAV Native macOS & Free Production Architecture

### 3.1 Local macOS Setup (Native, No Docker/VM)

`clamd` and `clamscan` are not currently installed on the local macOS machine. To run ClamAV natively without Docker or a VM:

1. **Install ClamAV via Homebrew:**
   ```bash
   brew install clamav
   ```

2. **Initialize `freshclam` configuration and download virus definitions:**
   ```bash
   cp "$(brew --prefix)/etc/clamav/freshclam.conf.sample" "$(brew --prefix)/etc/clamav/freshclam.conf"
   # Remove or comment out the "Example" line in freshclam.conf
   sed -i '' 's/^Example/#Example/' "$(brew --prefix)/etc/clamav/freshclam.conf"
   freshclam
   ```

3. **Configure and start `clamd`:**
   ```bash
   cp "$(brew --prefix)/etc/clamav/clamd.conf.sample" "$(brew --prefix)/etc/clamav/clamd.conf"
   # Remove or comment out the "Example" line in clamd.conf
   sed -i '' 's/^Example/#Example/' "$(brew --prefix)/etc/clamav/clamd.conf"
   ```
   Ensure `clamd.conf` enables a local socket or loopback TCP listener (`TCPSocket 3310` and `TCPAddr 127.0.0.1`), then start the daemon:
   ```bash
   clamd
   ```

4. **Verify local scanning:**
   ```bash
   clamdscan --version
   ```

### 3.2 Free Production Architecture

- **Never expose `clamd` TCP `3310` publicly.** `clamd` has no built-in authentication and must never be reachable from the public internet.
- **Private scanner worker:** Run `clamd` inside a private network boundary—either:
  - **Oracle Cloud Always Free** ARM/AMD VM with `clamd` bound to loopback/private interface, accessed only over a private VPC or **WireGuard** tunnel (or an authenticated internal HTTP/worker wrapper in front of `clamd`), or
  - **Fly.io private network** (`.internal` IPv6 private mesh) running a dedicated scanner worker reachable only by the application's private network.
- **Fail-closed feature flags:** Keep all material feature flags disabled until the live scanner passes end-to-end verification:
  ```env
  MATERIALS_ENABLED=false
  MATERIALS_UPLOADS_ENABLED=false
  MATERIALS_DOWNLOADS_ENABLED=false
  ```

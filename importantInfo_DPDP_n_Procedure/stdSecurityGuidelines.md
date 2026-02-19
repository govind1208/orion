# Security Standards & Implementation Guidelines
## WorkExplorerr LLP - Production Deployment

---

## Executive Summary

This document provides security standards for deploying WorkExplorerr to production. It covers data protection at rest and in transit, following industry standards: OWASP Top 10:2025, OWASP ASVS 5.0, and cloud provider best practices.

---

## Part 1: Industry Standards Reference

### 1.1 OWASP Top 10:2025 (Relevant Items)

| Rank | Risk | Relevance to WorkExplorerr |
|------|------|---------------------------|
| A01 | Broken Access Control | User roles, API authorization |
| A02 | Security Misconfiguration | Cloud settings, defaults |
| A03 | Software Supply Chain | npm/NuGet dependencies |
| A04 | Cryptographic Failures | Encryption implementation |
| A05 | Injection | SQL, NoSQL, command injection |
| A07 | Authentication Failures | Login, session, MFA |
| A09 | Security Logging & Alerting | Audit trails, monitoring |

### 1.2 Key Standards

| Standard | Scope | Level |
|----------|-------|-------|
| OWASP ASVS 5.0 | Application security | Level 1 (minimum) |
| ISO 27001 | Information security | Guidance |
| PCI-DSS SAQ-A | Payment card data | Via Razorpay |
| NIST Cybersecurity Framework | Overall security | Reference |

---

## Part 2: Data Encryption

### 2.1 Encryption at Rest

#### Database (PostgreSQL on Azure)

```yaml
# Azure PostgreSQL Configuration
encryption:
  type: AES-256
  key_management: Azure Key Vault
  transparent_data_encryption: enabled
  
settings:
  ssl_min_protocol_version: TLSv1.2
  log_connections: on
  log_disconnections: on
```

**Implementation:**
- Enable Transparent Data Encryption (TDE) - Azure default
- Use Azure Key Vault for key management
- Enable connection encryption (require SSL)

#### Blob Storage (Azure Blob)

```yaml
# Azure Blob Storage Configuration
encryption:
  type: AES-256
  scope: Account-level
  key_type: Microsoft-managed (or customer-managed via Key Vault)
  
settings:
  secure_transfer_required: true
  allow_blob_public_access: false
  minimum_tls_version: TLS1_2
```

#### Application-Level Encryption

For sensitive fields (beyond database encryption):

```typescript
// NestJS - Field-level encryption for sensitive data
import * as crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = process.env.ENCRYPTION_KEY; // 32 bytes from Key Vault

export function encrypt(plaintext: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(KEY, 'hex'), iv);
  
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag().toString('hex');
  
  // Format: iv:authTag:encryptedData
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

export function decrypt(ciphertext: string): string {
  const [ivHex, authTagHex, encrypted] = ciphertext.split(':');
  
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    Buffer.from(KEY, 'hex'),
    Buffer.from(ivHex, 'hex')
  );
  
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

// Usage: Encrypt PAN last 4 digits, bank account numbers
```

### 2.2 Encryption in Transit

#### TLS Configuration

```yaml
# Minimum TLS Configuration
tls:
  minimum_version: "1.2"
  preferred_version: "1.3"
  cipher_suites:
    - TLS_AES_256_GCM_SHA384
    - TLS_CHACHA20_POLY1305_SHA256
    - TLS_AES_128_GCM_SHA256
  
  # Disable weak ciphers
  disabled:
    - TLS_RSA_*
    - *_CBC_*
    - *_SHA (without SHA256/384)
```

#### HTTPS Enforcement (NestJS)

```typescript
// main.ts
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Security headers
  app.use(helmet({
    hsts: {
      maxAge: 31536000,  // 1 year
      includeSubDomains: true,
      preload: true
    },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", "https://api.razorpay.com"],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"]
      }
    }
  }));
  
  // Force HTTPS redirect
  app.use((req, res, next) => {
    if (req.headers['x-forwarded-proto'] !== 'https' && process.env.NODE_ENV === 'production') {
      return res.redirect(301, `https://${req.headers.host}${req.url}`);
    }
    next();
  });
}
```

#### Angular HTTP Interceptor

```typescript
// http.interceptor.ts
@Injectable()
export class SecurityInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Ensure all API calls use HTTPS
    if (req.url.startsWith('http://') && environment.production) {
      const secureReq = req.clone({
        url: req.url.replace('http://', 'https://')
      });
      return next.handle(secureReq);
    }
    return next.handle(req);
  }
}
```

### 2.3 Key Management

```yaml
# Azure Key Vault Configuration
key_vault:
  name: workexplorerr-prod-kv
  sku: standard
  
  secrets:
    - name: db-connection-string
      rotation: 90 days
    - name: encryption-key
      rotation: 365 days
    - name: jwt-secret
      rotation: 180 days
    - name: razorpay-api-key
      rotation: manual
  
  access_policies:
    - app_service: get, list
    - admin_group: get, list, set, delete
    
  network:
    default_action: deny
    allowed_ips: [app_service_outbound_ips]
    private_endpoint: enabled
```

---

## Part 3: Authentication & Authorization

### 3.1 Password Storage

```typescript
// Use Argon2id (OWASP recommended)
import * as argon2 from 'argon2';

const ARGON2_CONFIG = {
  type: argon2.argon2id,
  memoryCost: 65536,  // 64 MB
  timeCost: 3,        // 3 iterations
  parallelism: 4      // 4 threads
};

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_CONFIG);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return argon2.verify(hash, password);
}
```
### 4.3 XSS Prevention

```typescript
// Angular - Enable sanitization (default)
// Templates auto-sanitize by default

// For dynamic HTML (rare cases)
import { DomSanitizer } from '@angular/platform-browser';

// Backend - Sanitize before storage
import * as sanitizeHtml from 'sanitize-html';

const SANITIZE_CONFIG = {
  allowedTags: ['b', 'i', 'em', 'strong', 'p', 'br'],
  allowedAttributes: {},
  disallowedTagsMode: 'discard'
};

export function sanitizeUserInput(input: string): string {
  return sanitizeHtml(input, SANITIZE_CONFIG);
}
```

---

## Part 5: Security Headers

```typescript
// Complete security headers configuration
const SECURITY_HEADERS = {
  // Prevent clickjacking
  'X-Frame-Options': 'DENY',
  
  // Prevent MIME sniffing
  'X-Content-Type-Options': 'nosniff',
  
  // XSS protection (legacy browsers)
  'X-XSS-Protection': '1; mode=block',
  
  // Referrer policy
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  
  // Permissions policy
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
  
  // HSTS
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  
  // CSP
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    "connect-src 'self' https://api.razorpay.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ')
};
```

---

## Part 6: Logging & Monitoring

### 6.2 Azure Monitor Configuration

```yaml
# Application Insights
application_insights:
  enabled: true
  sampling_percentage: 100  # Production: adjust based on volume
  
  alerts:
    - name: "Failed Logins Spike"
      condition: "customEvents | where name == 'login_failure' | count > 50"
      window: 5m
      severity: 2
      
    - name: "Error Rate High"
      condition: "requests | where resultCode >= 500 | count > 10"
      window: 5m
      severity: 1
      
    - name: "Suspicious Activity"
      condition: "customEvents | where name == 'suspicious_activity'"
      window: 1m
      severity: 0
```

---

## Part 7: Dependency Security

### 7.1 npm Audit

```bash
# Run regularly (CI/CD)
npm audit --audit-level=high

# Auto-fix where possible
npm audit fix

# Check for outdated packages
npm outdated
```

### 7.2 Dependabot Configuration

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/backend"
    schedule:
      interval: "weekly"
    open-pull-requests-limit: 10
    
  - package-ecosystem: "npm"
    directory: "/frontend"
    schedule:
      interval: "weekly"
```

---

## Part 8: Environment Security

### 8.1 Environment Variables

```bash
# .env.production (NEVER commit to git)
NODE_ENV=production
DATABASE_URL=@Microsoft.KeyVault(SecretUri=https://vault.azure.net/secrets/db-url)
JWT_SECRET=@Microsoft.KeyVault(SecretUri=https://vault.azure.net/secrets/jwt-secret)
ENCRYPTION_KEY=@Microsoft.KeyVault(SecretUri=https://vault.azure.net/secrets/enc-key)

# Azure App Service - use Key Vault references
```

### 8.2 Git Security

```gitignore
# .gitignore
.env
.env.*
*.pem
*.key
secrets/
config/production.json
```

```bash
# Scan for secrets before commit
npx gitleaks detect --source . --verbose
```

---

## Part 9: API Security Checklist

| Category | Check | Status |
|----------|-------|--------|
| **Authentication** | | |
| | JWT with RS256 | ☐ |
| | Token expiry < 15 min | ☐ |
| | Refresh token rotation | ☐ |
| | MFA available | ☐ |
| **Authorization** | | |
| | Role-based access control | ☐ |
| | Resource-level permissions | ☐ |
| | Deny by default | ☐ |
| **Input Validation** | | |
| | All inputs validated | ☐ |
| | Parameterized queries | ☐ |
| | File upload restrictions | ☐ |
| **Encryption** | | |
| | TLS 1.2+ enforced | ☐ |
| | HSTS enabled | ☐ |
| | Data encrypted at rest | ☐ |
| | Sensitive fields encrypted | ☐ |
| **Rate Limiting** | | |
| | Global rate limits | ☐ |
| | Per-endpoint limits | ☐ |
| | Login attempt limits | ☐ |
| **Logging** | | |
| | Security events logged | ☐ |
| | No sensitive data in logs | ☐ |
| | Log retention configured | ☐ |
| **Headers** | | |
| | CSP configured | ☐ |
| | X-Frame-Options set | ☐ |
| | X-Content-Type-Options set | ☐ |

---

## Part 10: Pre-Production Security Review

### 10.1 Before Go-Live

1. ☐ Run `npm audit` - no high/critical vulnerabilities
2. ☐ OWASP ZAP scan - no high-risk findings
3. ☐ All secrets in Key Vault (not in code/config)
4. ☐ TLS certificate valid and auto-renewing
5. ☐ Database connections encrypted
6. ☐ Backup encryption verified
7. ☐ Rate limiting tested
8. ☐ Error messages don't leak info
9. ☐ Admin endpoints protected
10. ☐ Logging working and monitored

### 10.2 Ongoing

- Weekly: Dependency audit
- Monthly: Access review
- Quarterly: Penetration test (when budget allows)
- Annually: Full security assessment

---

*Document Version: 1.0*  
*Last Updated: [DATE]*  
*Owner: Security Team*

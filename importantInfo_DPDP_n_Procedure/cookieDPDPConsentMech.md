# Cookie Consent & DPDP Consent Mechanisms
## WorkExplorerr LLP

---

## Part 1: Cookie Consent Implementation

### 1.1 Cookie Banner Text

**Initial Banner (Bottom of Screen):**
```
🍪 We use cookies

WorkExplorerr uses cookies for essential functions, analytics, and to 
improve your experience.

[Accept All]  [Customize]  [Reject Non-Essential]

By clicking "Accept All", you consent to all cookies. 
View our [Cookie Policy] for details.
```

### 1.2 Cookie Categories

| Category | Required | Default | Cookies |
|----------|----------|---------|---------|
| **Essential** | Yes | ON (no toggle) | Session, CSRF, Auth tokens |
| **Functional** | No | OFF | Language preference, UI settings |
| **Analytics** | No | OFF | Usage tracking (anonymized) |

**Note:** No advertising/marketing cookies (we don't do targeted ads).

### 1.3 Cookie Preference Center

```
Cookie Preferences

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

☑ Essential Cookies (Always On)
   Required for the website to function. Cannot be disabled.
   - Session management
   - Security tokens
   - Load balancing

☐ Functional Cookies
   Remember your preferences and settings.
   - Language selection
   - Theme preference
   - Recently viewed items

☐ Analytics Cookies
   Help us understand how visitors use our site (anonymized).
   - Page views
   - Feature usage
   - Error tracking

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[Save Preferences]  [Accept All]

You can change these settings anytime via Settings > Privacy.
```

### 1.4 Technical Implementation

```javascript
// Cookie consent configuration
const cookieConfig = {
  essential: {
    enabled: true,  // Always true, cannot be changed
    cookies: ['session_id', 'csrf_token', 'auth_token']
  },
  functional: {
    enabled: false,  // Default off
    cookies: ['language', 'theme', 'recent_views']
  },
  analytics: {
    enabled: false,  // Default off
    cookies: ['_ga', '_analytics_session']
  }
};

// Set consent cookie (expires 1 year)
function setConsentCookie(preferences) {
  document.cookie = `cookie_consent=${JSON.stringify(preferences)}; 
    max-age=31536000; path=/; secure; samesite=strict`;
}

// Check consent before setting non-essential cookies
function canSetCookie(category) {
  const consent = getConsentCookie();
  if (category === 'essential') return true;
  return consent?.[category]?.enabled || false;
}
```

### 1.5 Cookie Policy Page

Create a `/cookie-policy` page with:
- List of all cookies used
- Purpose of each cookie
- Duration/expiry
- How to manage cookies
- Link to browser cookie settings

---

## Part 2: DPDP Act Consent Mechanisms

### 2.1 Consent Requirements (DPDP Act)

| Requirement | Implementation |
|-------------|----------------|
| Free | No pre-checked boxes; genuine choice |
| Specific | Separate consent for each purpose |
| Informed | Clear notice before consent |
| Unconditional | No bundling with unrelated terms |
| Clear affirmative action | Active opt-in required |

### 2.2 Registration Consent Flow

**Step 1: Account Creation**
```
Create Your Account

Email: [________________]
Password: [________________]
Phone: [________________]

☐ I have read and agree to the Terms of Service*
☐ I have read the Privacy Policy*

[Continue]

*Required to create account
```

**Step 2: Data Collection Consent (Separate Screen)**
```
How We'll Use Your Information

We need your consent for the following:

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

REQUIRED FOR SERVICE

☑ Account Management
   Create and manage your WorkExplorerr account
   Data: Name, email, phone
   [View Details]

☑ Identity Verification  
   Verify your identity for platform trust & safety
   Data: ID documents, last 4 digits of Aadhaar/PAN
   [View Details]

☑ Payment Processing
   Process payments and payouts
   Data: Bank details (via Razorpay)
   [View Details]

☑ Platform Communication
   Send essential service updates
   Data: Email, phone
   [View Details]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

OPTIONAL

☐ Platform Improvements
   Help us improve by sharing usage data
   Data: Anonymized usage patterns
   [View Details]

☐ Marketing Communications
   Receive tips, updates, and promotional content
   Data: Email
   [View Details]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[Continue with Required Only]  [Accept All & Continue]
```

### 2.3 Granular Consent Collection

**Each consent item expands to show:**
```
▼ Identity Verification

Purpose: To verify your identity and build trust on our platform

Data Collected:
• Full name
• Last 4 digits of Aadhaar (user-entered)
• Last 4 digits of PAN (user-entered)
• Government ID (Driver's License or Voter ID)
• Education documents (via Digilocker)

How Used:
• Displayed as "Verified" badge on your profile
• Prevents fraudulent accounts
• Required for high-value projects

Shared With:
• Third-party KYC verification provider
• Not shared with clients (only verification status)

Storage: India (encrypted)
Retention: Duration of account + 3 years

☑ I consent to identity verification processing

[Read full Privacy Policy]
```

### 2.4 Consent Management (Post-Registration)

**Settings > Privacy & Data**
```
Manage Your Consents

Active Consents:

☑ Account Management           [Cannot Withdraw - Required for service]
☑ Identity Verification        [Withdraw Consent]
☑ Payment Processing           [Cannot Withdraw - Active transactions]
☑ Platform Communication       [Manage Preferences]
☑ Platform Improvements        [Withdraw Consent]
☐ Marketing Communications     [Give Consent]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Other Options:

[Download My Data]  [Delete My Account]  [View Consent History]
```

### 2.5 Consent Withdrawal Flow

```
Withdraw Consent: Platform Improvements

You are about to withdraw consent for usage data collection.

What will change:
• We will stop collecting anonymized usage data
• Your existing usage data will be deleted within 30 days
• No impact on your account or services

What will NOT change:
• Your account remains active
• All other consents remain unchanged
• Your profile and data are unaffected

☐ I understand and want to withdraw my consent

[Cancel]  [Withdraw Consent]
```

### 2.6 Consent Record Storage

**Database Schema:**
```sql
CREATE TABLE consent_records (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  consent_type VARCHAR(50) NOT NULL,  -- 'identity_verification', 'marketing', etc.
  status BOOLEAN NOT NULL,            -- true = consented, false = withdrawn
  version VARCHAR(10) NOT NULL,       -- policy version at time of consent
  ip_address VARCHAR(45),
  user_agent TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  withdrawal_timestamp TIMESTAMP WITH TIME ZONE,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX idx_consent_user ON consent_records(user_id);
CREATE INDEX idx_consent_type ON consent_records(consent_type);
```

### 2.7 Consent Log Entry Example

```json
{
  "consent_id": "c7d8e9f0-1234-5678-9abc-def012345678",
  "user_id": "a1b2c3d4-5678-90ab-cdef-123456789012",
  "consent_type": "identity_verification",
  "status": true,
  "notice_version": "1.0",
  "privacy_policy_version": "1.0",
  "timestamp": "2026-01-28T10:30:00Z",
  "ip_address": "203.0.113.45",
  "user_agent": "Mozilla/5.0...",
  "consent_text_shown": "I consent to identity verification processing...",
  "withdrawal_timestamp": null
}
```

---

## Part 3: Notice Requirements

### 3.1 Privacy Notice (Pre-Consent)

Per DPDP Rules, the notice must be:
- **Independent:** Separate from Terms of Service
- **Clear:** Plain language, no legal jargon
- **Itemized:** List each data category and purpose
- **Accessible:** Available in English + scheduled Indian languages

### 3.2 Notice Template Structure

```
PRIVACY NOTICE
WorkExplorerr LLP

Before you give consent, please understand:

WHAT WE COLLECT          WHY WE COLLECT IT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Name, Email, Phone    →  Create your account
ID Documents          →  Verify your identity  
Bank Details          →  Process payments
Usage Data            →  Improve our platform

YOUR RIGHTS:
• Access your data
• Correct inaccuracies
• Delete your data
• Withdraw consent

CONTACT US:
privacy@workexplorerr.com
Grievance Officer: [NAME]

[View Full Privacy Policy]
```

### 3.3 Retrospective Notice (Existing Users)

For users who signed up before DPDP enforcement:

```
Subject: Important Update to Our Privacy Practices

Dear [NAME],

India's Digital Personal Data Protection Act is now in effect.

We're writing to inform you about the personal data we hold about you 
and how we use it.

DATA WE HAVE:
• Account Information: Name, email, phone
• Verification Data: ID verification status
• Transaction History: [X] completed projects

HOW WE USE IT:
• Provide our marketplace services
• Process payments
• Communicate about your account

YOUR RIGHTS:
You can now exercise new rights under Indian law:
• Access your data: [Link]
• Correct your data: [Link]
• Delete your data: [Link]
• Withdraw consent: [Link]

No action is required if you're happy to continue.

Questions? Contact privacy@workexplorerr.com

WorkExplorerr Team
```

---

## Part 4: Implementation Checklist

### Pre-Launch
- [ ] Cookie banner implemented
- [ ] Cookie preference center built
- [ ] Cookie policy page created
- [ ] Registration consent flow built
- [ ] Consent database schema created
- [ ] Privacy notice drafted and reviewed
- [ ] Consent management UI in settings
- [ ] Withdrawal flow implemented
- [ ] Consent logging functional

### Testing
- [ ] All consent toggles work correctly
- [ ] Cookies only set after consent
- [ ] Consent records properly logged
- [ ] Withdrawal stops relevant processing
- [ ] Notice displays correctly on mobile
- [ ] Multi-language support (if applicable)

### Documentation
- [ ] Cookie inventory documented
- [ ] Consent flows documented
- [ ] Data mapping complete
- [ ] Retention periods defined

---

*Last Updated: [DATE]*

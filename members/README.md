# Member portal

The login is at `/members/`. Serve the repository over HTTPS or localhost:
Web Crypto and membership fetching do not work reliably from a `file://` URL.
An empty `members` array in `data/members.json` prevents all member logins.

## Manage members

Calculate the SHA-256 hash of the exact 10 digits, encoded as UTF-8. For example,
in Windows PowerShell, the following prompts for the number without displaying it
and prints only the lowercase hash:

```powershell
$secure = Read-Host '10-digit WhatsApp number' -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
    $number = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    if ($number -cnotmatch '^[0-9]{10}$') { throw 'Enter exactly 10 digits.' }
    $sha = [Security.Cryptography.SHA256]::Create()
    try {
        ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($number)))).Replace('-', '').ToLowerInvariant()
    } finally { $sha.Dispose() }
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    Remove-Variable number -ErrorAction SilentlyContinue
}
```

Add a record to the `members` array in `data/members.json`, replacing the
placeholder with the calculated hash. Separate multiple records with commas;
each hash must appear only once.

```json
{
  "members": [
    {
      "hash": "REPLACE_WITH_64_CHARACTER_LOWERCASE_HASH",
      "courses": {
        "bitcoin-technical-community": { "status": "active", "expiry": "2027-12-31" },
        "mastering-bitcoin": { "status": "inactive", "expiry": null }
      }
    }
  ]
}
```

Never put phone numbers in the file. The supported course IDs are
`bitcoin-technical-community`, `introduction-bitcoin` and `mastering-bitcoin`. Each course has an independent entitlement:
add its course ID under `courses`, set its status to `active`, and provide its
own expiry or `null` for permanent access. A course can be omitted when the member has no entitlement.
To renew, update that course's expiry and status; to deactivate, set its status
to `inactive` (its expiry can be `null`). Active entitlements require a valid
`YYYY-MM-DD` expiry or `null` for no expiry. Dates are inclusive through the end
of the date in India. An expired
or inactive course does not prevent access to another active, unexpired course.
There is no separate membership-level status or expiry. Invalid records prevent
verification. A recognised member with no available active courses can log in
but cannot open course content.
Changes take effect only after the owner commits, pushes and GitHub Pages
publishes them; cached deployment content may take time to update.

After editing membership data and before committing or pushing, open PowerShell
in the repository root and run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\members\validate-members.ps1
```

Correct any reported errors and rerun until it reports the data is valid.
The execution-policy option applies only to that PowerShell process.
This checks the JSON structure, unique hashes, the supported course IDs, statuses and dates;
it does not verify enrolments or publish changes. Invalid data blocks membership
verification for everyone, so do not publish until the check passes.

## Course content and limitations

Edit `data/courses.js` to add or reorder modules and lessons. Each module has
a `title`, a `topics` array and a `lessons` array. Add an approved lesson as
`{ title: "Lesson title", videoId: "11-character-ID" }`; the order in the array
is the display order. Kannada lesson titles can include `lang: "kn"`. The
community course retains its modules and videos. Introduction to Bitcoin in Kannada is
published and available to members with an active entitlement. Mastering Bitcoin:
The Advanced Technical Masterclass remains unpublished and unavailable through
the portal, even if a member has an active entitlement. Course data and video IDs
are publicly retrievable even while a course is unpublished.

Course IDs identify entitlements; `pageSlug` in `data/courses.js` preserves each
existing member-course URL and must match its HTML filename.

The old `/members/course.html` address redirects to the community course,
which performs the same entitlement checks as its new address.

This is a convenience gate, not secure authentication. The JSON, phone-number
hashes, course HTML and any video URLs are public. Phone-number hashes can be
enumerated, browser checks can be bypassed, and unlisted videos can be shared.
The session stores the hash, not the phone number, in the current browser tab.
Returning to member login in that tab rechecks the session and opens Learning.
Membership is also checked again when a protected page opens or is restored.

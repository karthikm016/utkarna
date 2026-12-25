# Member portal

The login is at `/members/`. Serve the repository over HTTPS or localhost:
Web Crypto and membership fetching do not work reliably from a `file://` URL.
An empty `data/members.json` prevents all member logins.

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

Add a record to the JSON array in `data/members.json`, replacing the placeholder
with the calculated hash. Separate multiple records with commas; each hash
must appear only once.

```json
[
  {
    "hash": "REPLACE_WITH_64_CHARACTER_LOWERCASE_HASH",
    "expiry": "2027-12-31",
    "status": "active"
  }
]
```

Never put phone numbers in the file. To renew, update the expiry and set the
status to `active`. To deactivate, set it to `inactive`. Expiry is inclusive
through the end of the date in India. Invalid records prevent verification.
Changes take effect only after the owner commits, pushes and GitHub Pages
publishes them; cached deployment content may take time to update.

## Course content and limitations

Module 1 contains the first two approved videos. The remaining lessons and
video links still need to be supplied by the owner. Add approved lessons to the
appropriate module in `members/course.html`, following the existing lesson
markup with its YouTube video ID, title and link.

This is a convenience gate, not secure authentication. The JSON, phone-number
hashes, course HTML and any video URLs are public. Phone-number hashes can be
enumerated, browser checks can be bypassed, and unlisted videos can be shared.
The session stores the hash, not the phone number, in the current browser tab.
Membership is checked again when the course page opens or is restored.

param(
    [string]$Path = (Join-Path $PSScriptRoot '..\data\members.json')
)

$ErrorActionPreference = 'Stop'

function Test-MemberDate($Value) {
    if ($Value -isnot [string] -or $Value -cnotmatch '^\d{4}-\d{2}-\d{2}$') {
        return $false
    }
    $date = [datetime]::MinValue
    return [datetime]::TryParseExact(
        $Value, 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture,
        [Globalization.DateTimeStyles]::None, [ref]$date
    )
}

try {
    $json = Get-Content -LiteralPath $Path -Raw
    $convert = Get-Command ConvertFrom-Json
    if ($convert.Parameters.ContainsKey('DateKind')) {
        $data = ConvertFrom-Json -InputObject $json -DateKind String
    } else {
        $data = ConvertFrom-Json -InputObject $json
    }
} catch {
    throw 'Unable to read valid membership JSON. Check the file path and JSON syntax.'
}

if ($data -isnot [pscustomobject] -or
    $data.PSObject.Properties.Name -cnotcontains 'members' -or
    $data.members -isnot [array]) {
    throw 'Membership data must contain a members array.'
}

$seen = New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::Ordinal)
for ($i = 0; $i -lt $data.members.Count; $i++) {
    $member = $data.members[$i]
    $label = "Member record $($i + 1)"
    if ($member -isnot [pscustomobject] -or
        $member.PSObject.Properties.Name -cnotcontains 'hash' -or
        $member.hash -isnot [string] -or $member.hash -cnotmatch '\A[0-9a-f]{64}\z' -or
        $member.PSObject.Properties.Name -cnotcontains 'courses' -or
        $member.courses -isnot [pscustomobject]) {
        throw "$label has an invalid hash or courses object."
    }
    if (-not $seen.Add($member.hash)) {
        throw "$label has a duplicate hash."
    }
    foreach ($course in $member.courses.PSObject.Properties) {
        $access = $course.Value
        if ($course.Name -cnotin @('bitcoin-technical-community', 'mastering-bitcoin')) {
            throw "$label has an unknown course ID '$($course.Name)'."
        }
        if ($access -isnot [pscustomobject] -or
            $access.PSObject.Properties.Name -cnotcontains 'status' -or
            $access.status -isnot [string] -or $access.status -cnotin @('active', 'inactive') -or
            $access.PSObject.Properties.Name -cnotcontains 'expiry' -or
            ($null -ne $access.expiry -and -not (Test-MemberDate $access.expiry)) -or
            ($access.status -ceq 'active' -and -not (Test-MemberDate $access.expiry))) {
            throw "$label has an invalid entitlement for course '$($course.Name)'."
        }
    }
}

Write-Output "Membership data is valid: $($data.members.Count) member record(s)."

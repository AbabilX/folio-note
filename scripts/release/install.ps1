$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$BaseUrl = if ($env:FOLIO_NOTE_BASE_URL) { $env:FOLIO_NOTE_BASE_URL } else { "https://assetsbox.ababilx.com" }
$ReleaseUrl = "$BaseUrl/folio-note"
$WorkDir = Join-Path $env:TEMP ("folio-note-install-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $WorkDir | Out-Null

try {
    Write-Host "Checking the latest Folio Note..."
    $Stamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
    $Latest = Invoke-RestMethod -UseBasicParsing -Uri "$ReleaseUrl/latest.json?t=$Stamp"
    $Entry = $Latest.platforms."windows-x86_64"
    if (-not $Entry) { throw "no Windows build for $($Latest.version) yet" }
    if ($Latest.version -notmatch '^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$') { throw "latest.json has no valid version" }
    $InstallerName = ($Entry.url_installer -split "/")[-1]
    if ($InstallerName -notmatch '^[A-Za-z0-9][A-Za-z0-9._-]*\.exe$' -or $InstallerName.Contains("..")) { throw "unexpected file name $InstallerName" }
    $InstallerUrl = "$ReleaseUrl/v$($Latest.version)/$InstallerName"
    if ($Entry.sha256_installer -notmatch '^[0-9a-f]{64}$') { throw "latest.json has no valid checksum" }

    $Installer = Join-Path $WorkDir "folio-note-setup.exe"
    Write-Host "Downloading Folio Note $($Latest.version)..."
    Invoke-WebRequest -UseBasicParsing -Uri $InstallerUrl -OutFile $Installer
    $Actual = (Get-FileHash -Algorithm SHA256 -Path $Installer).Hash.ToLowerInvariant()
    if ($Actual -ne $Entry.sha256_installer) { throw "checksum mismatch, the download was not installed" }

    Write-Host "Installing..."
    $Process = Start-Process -FilePath $Installer -ArgumentList "/S", "/R" -Wait -PassThru
    if ($Process.ExitCode -ne 0) { throw "the installer stopped with code $($Process.ExitCode)" }
    Write-Host "Folio Note $($Latest.version) is installed."
}
catch {
    Write-Host "Folio Note install failed: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
    Remove-Item -Recurse -Force -Path $WorkDir -ErrorAction SilentlyContinue
}

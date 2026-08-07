# Creates local nexStayIn PostgreSQL role + database (matches .env DATABASE_URL).
# Usage:
#   .\scripts\init-postgres.ps1
#   .\scripts\init-postgres.ps1 -PostgresPassword 'your-postgres-password'
#   .\scripts\init-postgres.ps1 -TrustBootstrap   # if postgres password is forgotten (Admin shell)

param(
  [string]$PostgresPassword,
  [string]$PostgresUser = 'postgres',
  [string]$DbUser = 'stayid',
  [string]$DbPassword = 'stayid',
  [string]$DbName = 'stayid',
  [string]$PgHost = '127.0.0.1',
  [int]$Port = 5432,
  [switch]$TrustBootstrap
)

$ErrorActionPreference = 'Continue'

function Find-Psql {
  $cmd = Get-Command psql -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  foreach ($ver in @(18, 17, 16)) {
    $path = "C:\Program Files\PostgreSQL\$ver\bin\psql.exe"
    if (Test-Path $path) { return $path }
  }
  throw 'psql not found. Install PostgreSQL 16+ and ensure bin is on PATH.'
}

function Find-PgDataDir {
  foreach ($ver in @(18, 17, 16)) {
    $path = "C:\Program Files\PostgreSQL\$ver\data"
    if (Test-Path (Join-Path $path 'pg_hba.conf')) { return $path }
  }
  throw 'Could not find PostgreSQL data directory (pg_hba.conf).'
}

function Test-PsqlAuth {
  param(
    [string]$User,
    [string]$Password,
    [string]$Database = 'postgres'
  )
  $prev = $env:PGPASSWORD
  $env:PGPASSWORD = $Password
  & $psql -U $User -h $PgHost -p $Port -d $Database -tAc 'SELECT 1' 2>$null | Out-Null
  $ok = $LASTEXITCODE -eq 0
  if ($prev) { $env:PGPASSWORD = $prev } else { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
  return $ok
}

function Invoke-PsqlAs {
  param(
    [string]$User,
    [string]$Password,
    [string]$Database,
    [string]$Sql
  )
  $prev = $env:PGPASSWORD
  $env:PGPASSWORD = $Password
  $psqlArgs = @('-U', $User, '-h', $PgHost, '-p', $Port, '-d', $Database, '-v', 'ON_ERROR_STOP=1', '-c', $Sql)
  & $psql @psqlArgs
  $code = $LASTEXITCODE
  if ($prev) { $env:PGPASSWORD = $prev } else { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
  if ($code -ne 0) { throw "psql failed (exit $code)" }
}

function Test-DatabaseExists {
  param([string]$User, [string]$Password)
  $prev = $env:PGPASSWORD
  $env:PGPASSWORD = $Password
  $exists = & $psql -U $User -h $PgHost -p $Port -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DbName'"
  if ($prev) { $env:PGPASSWORD = $prev } else { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
  return ($null -ne $exists -and $exists.Trim() -eq '1')
}

function Invoke-TrustBootstrap {
  $dataDir = Find-PgDataDir
  $hbaPath = Join-Path $dataDir 'pg_hba.conf'
  $pgCtl = Join-Path (Split-Path $psql) 'pg_ctl.exe'

  Write-Host 'Trust bootstrap: temporarily allowing passwordless local connections...'
  Write-Host "  Data dir: $dataDir"

  $backup = "$hbaPath.stayid-backup"
  Copy-Item $hbaPath $backup -Force

  $trustBlock = @"

# STAYID TEMP (removed automatically) - local trust for bootstrap
host    all             all             127.0.0.1/32            trust
host    all             all             ::1/128                 trust
"@

  try {
    Add-Content -Path $hbaPath -Value $trustBlock -Encoding ascii
    & $pgCtl reload -D $dataDir
    if ($LASTEXITCODE -ne 0) { throw 'pg_ctl reload failed - run PowerShell as Administrator.' }

    Write-Host 'Creating role and database as postgres (no password)...'
    & $psql -U $PostgresUser -h $PgHost -p $Port -d postgres -c "CREATE ROLE $DbUser WITH LOGIN PASSWORD '$DbPassword';" 2>$null | Out-Null
    & $psql -U $PostgresUser -h $PgHost -p $Port -d postgres -v ON_ERROR_STOP=1 -c "ALTER ROLE $DbUser WITH LOGIN PASSWORD '$DbPassword';"
    if ($LASTEXITCODE -ne 0) { throw "Could not ensure role '$DbUser'." }

    $exists = & $psql -U $PostgresUser -h $PgHost -p $Port -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DbName'"
    if ($exists.Trim() -ne '1') {
      & $psql -U $PostgresUser -h $PgHost -p $Port -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE $DbName OWNER $DbUser;"
      if ($LASTEXITCODE -ne 0) { throw "Could not create database '$DbName'." }
    }
  } finally {
    Copy-Item $backup $hbaPath -Force
    Remove-Item $backup -Force -ErrorAction SilentlyContinue
    & $pgCtl reload -D $dataDir | Out-Null
    Write-Host 'Restored pg_hba.conf and reloaded PostgreSQL.'
  }
}

$psql = Find-Psql
Write-Host "Using psql: $psql (host ${PgHost}:$Port)"

# Fast path: app user + database already configured
if ((Test-PsqlAuth -User $DbUser -Password $DbPassword -Database $DbName)) {
  Write-Host "Database '$DbName' and user '$DbUser' are already ready."
  Write-Host ""
  Write-Host 'PostgreSQL ready. Next: npm run setup; npm run dev'
  exit 0
}

$stayidCanLogin = Test-PsqlAuth -User $DbUser -Password $DbPassword -Database 'postgres'
$dbExists = $false
if ($stayidCanLogin) {
  $dbExists = Test-DatabaseExists -User $DbUser -Password $DbPassword
  Write-Host "User '$DbUser' exists; database '$DbName' exists: $dbExists"
}

if ($TrustBootstrap) {
  Invoke-TrustBootstrap
} elseif ($stayidCanLogin -and -not $dbExists) {
  Write-Host "User '$DbUser' exists but database '$DbName' is missing (needs superuser)."
  if (-not $PostgresPassword) {
    Write-Host ""
    Write-Host "Enter the postgres superuser password from PostgreSQL install,"
    Write-Host "or re-run as Administrator with trust bootstrap:"
    Write-Host "  npm run db:init:trust"
    Write-Host ""
    $secure = Read-Host 'PostgreSQL password for user postgres (Ctrl+C to abort)' -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
      $PostgresPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto($ptr)
    } finally {
      [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    }
  }

  if (-not (Test-PsqlAuth -User $PostgresUser -Password $PostgresPassword)) {
    Write-Host ""
    Write-Host "ERROR: postgres password was rejected."
    Write-Host ('Your ' + $DbUser + ' role already exists; only the database is missing.')
    Write-Host ""
    Write-Host 'Option A - open pgAdmin, connect as postgres, run:'
    Write-Host "  CREATE DATABASE stayid OWNER stayid;"
    Write-Host ""
    Write-Host 'Option B - run trust bootstrap (Admin PowerShell):'
    Write-Host "  npm run db:init:trust"
    throw 'postgres authentication failed'
  }

  Invoke-PsqlAs -User $PostgresUser -Password $PostgresPassword -Database 'postgres' -Sql "CREATE DATABASE $DbName OWNER $DbUser;"
} else {
  if (-not $PostgresPassword) {
    $secure = Read-Host 'PostgreSQL password for user postgres (set during install)' -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
      $PostgresPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto($ptr)
    } finally {
      [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    }
  }

  if (-not (Test-PsqlAuth -User $PostgresUser -Password $PostgresPassword)) {
    Write-Host ""
    Write-Host "ERROR: postgres password was rejected."
    Write-Host "If you forgot it, run as Administrator:"
    Write-Host "  npm run db:init:trust"
    throw 'postgres authentication failed'
  }

  Write-Host "Ensuring role '$DbUser'..."
  try {
    Invoke-PsqlAs -User $PostgresUser -Password $PostgresPassword -Database 'postgres' -Sql "CREATE ROLE $DbUser WITH LOGIN PASSWORD '$DbPassword';"
    Write-Host "  Created role $DbUser"
  } catch {
    Invoke-PsqlAs -User $PostgresUser -Password $PostgresPassword -Database 'postgres' -Sql "ALTER ROLE $DbUser WITH LOGIN PASSWORD '$DbPassword';"
    Write-Host "  Updated password for existing role $DbUser"
  }

  if (-not (Test-DatabaseExists -User $PostgresUser -Password $PostgresPassword)) {
    Write-Host "Creating database '$DbName'..."
    Invoke-PsqlAs -User $PostgresUser -Password $PostgresPassword -Database 'postgres' -Sql "CREATE DATABASE $DbName OWNER $DbUser;"
  } else {
    Write-Host "Database '$DbName' already exists."
  }
}

Write-Host "Verifying login as '$DbUser'..."
if (-not (Test-PsqlAuth -User $DbUser -Password $DbPassword -Database $DbName)) {
  throw "User '$DbUser' cannot connect to database '$DbName'."
}

Write-Host ""
Write-Host 'PostgreSQL ready. Next: npm run setup; npm run dev'

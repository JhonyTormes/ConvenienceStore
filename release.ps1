param(
    [string]$Version = "1.0.0",
    [switch]$SkipPack
)

$ErrorActionPreference = "Stop"

$VpkVersion = "1.2.161"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$frontendDir = Join-Path $root "frontend"
$backendProject = Join-Path $root "backend\ConvenienceStore.Api\ConvenienceStore.Api.csproj"
$backendDir = Split-Path -Parent $backendProject
$wwwroot = Join-Path $backendDir "wwwroot"
$publishDir = Join-Path $root "dist\MPConveniencia"
$releasesDir = Join-Path $root "dist\Releases"

function Invoke-Native {
    param(
        [string]$Command,
        [string[]]$Arguments,
        [string]$WorkingDirectory
    )

    Write-Host "  > $Command $($Arguments -join ' ')"
    Push-Location $WorkingDirectory
    try {
        & $Command @Arguments
        if ($LASTEXITCODE -ne 0) {
            throw "Falhou: $Command (codigo $LASTEXITCODE)"
        }
    }
    finally {
        Pop-Location
    }
}

Write-Host "==> 1/4 Compilando o site (frontend)"
Invoke-Native "npm" @("ci", "--no-audit", "--no-fund") $frontendDir
Invoke-Native "npm" @("run", "build") $frontendDir

Write-Host "==> 2/4 Copiando o site para wwwroot"
if (Test-Path $wwwroot) {
    Remove-Item $wwwroot -Recurse -Force
}
New-Item -ItemType Directory -Path $wwwroot -Force | Out-Null
Copy-Item (Join-Path $frontendDir "dist\*") $wwwroot -Recurse -Force

Write-Host "==> 3/4 Publicando a aplicacao (.NET self-contained)"
if (Test-Path $publishDir) {
    Remove-Item $publishDir -Recurse -Force
}

Invoke-Native "dotnet" @(
    "publish", $backendProject,
    "-c", "Release",
    "-r", "win-x64",
    "--self-contained", "true",
    "-p:DebugType=None",
    "-p:DebugSymbols=false",
    "-p:Version=$Version",
    "-o", $publishDir
) $root

$devFiles = @(
    "appsettings.Development.json",
    "MPConveniencia.pdb",
    "conveniencestore.db",
    "MPConveniencia.staticwebassets.endpoints.json",
    "web.config"
)
foreach ($name in $devFiles) {
    $path = Join-Path $publishDir $name
    if (Test-Path $path) {
        Remove-Item $path -Force
    }
}

# Variantes comprimidas geradas pelo SDK nao sao usadas por UseStaticFiles.
Get-ChildItem $publishDir -Recurse -File -Include *.br, *.gz | Remove-Item -Force

if ($SkipPack) {
    Write-Host "Aplicacao publicada em: $publishDir"
    exit 0
}

Write-Host "==> 4/4 Empacotando com Velopack"

$vpk = Get-Command "vpk" -ErrorAction SilentlyContinue
if (-not $vpk) {
    Write-Warning "Velopack CLI (vpk) nao encontrado."
    Write-Warning "Instale com: dotnet tool install -g vpk --version $VpkVersion"
    Write-Host "Aplicacao publicada em: $publishDir"
    exit 0
}

if (Test-Path $releasesDir) {
    Remove-Item $releasesDir -Recurse -Force
}

Invoke-Native $vpk.Source @(
    "pack",
    "--packId", "MPConvenienciaApp",
    "--packVersion", $Version,
    "--packDir", $publishDir,
    "--mainExe", "MPConveniencia.exe",
    "--packTitle", "MP Conveniência",
    "--icon", (Join-Path $backendDir "Assets\app.ico"),
    "--runtime", "win-x64",
    "--outputDir", $releasesDir
) $root

Write-Host ""
Write-Host "Pacotes gerados em: $releasesDir"
Get-ChildItem $releasesDir -File | ForEach-Object {
    Write-Host ("  {0} ({1:N1} MB)" -f $_.Name, ($_.Length / 1MB))
}

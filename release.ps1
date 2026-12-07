param(
    [string]$Version = "1.0.0",
    [switch]$SkipInstaller
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$frontendDir = Join-Path $root "frontend"
$backendProject = Join-Path $root "backend\ConvenienceStore.Api\ConvenienceStore.Api.csproj"
$backendDir = Split-Path -Parent $backendProject
$wwwroot = Join-Path $backendDir "wwwroot"
$publishDir = Join-Path $root "dist\MPConveniencia"
$setupFile = Join-Path $root "dist\MPConveniencia-Setup-$Version.exe"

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

Write-Host "==> 3/4 Publicando o executavel (.NET self-contained)"
if (Test-Path $publishDir) {
    Remove-Item $publishDir -Recurse -Force
}

Invoke-Native "dotnet" @(
    "publish", $backendProject,
    "-c", "Release",
    "-r", "win-x64",
    "--self-contained", "true",
    "-p:PublishSingleFile=true",
    "-p:IncludeNativeLibrariesForSelfExtract=true",
    "-p:EnableCompressionInSingleFile=true",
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

if ($SkipInstaller) {
    Write-Host "Executavel pronto em: $publishDir"
    exit 0
}

Write-Host "==> 4/4 Gerando o instalador (Inno Setup)"

$programFilesX86 = [Environment]::GetFolderPath("ProgramFilesX86")
$programFiles = [Environment]::GetFolderPath("ProgramFiles")
$localAppData = [Environment]::GetFolderPath("LocalApplicationData")

$iscc = @(
    (Join-Path $programFilesX86 "Inno Setup 6\ISCC.exe"),
    (Join-Path $programFiles "Inno Setup 6\ISCC.exe"),
    (Join-Path $localAppData "Programs\Inno Setup 6\ISCC.exe")
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $iscc) {
    $command = Get-Command "ISCC.exe" -ErrorAction SilentlyContinue
    if ($command) {
        $iscc = $command.Source
    }
}

if (-not $iscc) {
    Write-Warning "Inno Setup 6 nao encontrado."
    Write-Warning "Baixe em https://jrsoftware.org/isinfo.php e execute este script novamente."
    Write-Host "Executavel pronto em: $publishDir"
    exit 0
}

Invoke-Native $iscc @("/DAppVersion=$Version", "installer.iss") $root

if (-not (Test-Path $setupFile)) {
    throw "O instalador nao foi gerado em $setupFile"
}

$sizeMb = [math]::Round((Get-Item $setupFile).Length / 1MB, 1)
Write-Host ""
Write-Host "Instalador criado: $setupFile ($sizeMb MB)"

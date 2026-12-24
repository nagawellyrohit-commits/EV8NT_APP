# Deploy ee22ecb APK, forward port 4000, and run all 10 Maestro E2E flows on Galaxy S24+
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
$apk = "z:\Brands\Web_data\Ev8nts App\releases\ev8nt-dev-preview-android.apk"
$env:JAVA_HOME = "$env:LOCALAPPDATA\ev8nt-jdk17\jdk17"
$env:PATH = "$env:LOCALAPPDATA\ev8nt-jdk17\jdk17\bin;$env:LOCALAPPDATA\maestro\maestro\bin;$env:LOCALAPPDATA\Android\Sdk\platform-tools;" + $env:PATH
$maestro = "$env:LOCALAPPDATA\maestro\maestro\bin\maestro.bat"
$outDir = "z:\Brands\Web_data\Ev8nts App\releases\maestro-evidence"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

Write-Host "=== 1. Checking Authorized Android Device ===" -ForegroundColor Cyan
$devs = & $adb devices
Write-Host $devs
if ($devs -notmatch "\tdevice") {
    Write-Host "[ACTION REQUIRED] Unlock Galaxy S24+, toggle USB Debugging OFF/ON, and tap Allow." -ForegroundColor Yellow
    exit 2
}

Write-Host "=== 2. Installing Latest EV8NT APK (ee22ecb) ===" -ForegroundColor Cyan
& $adb install -r $apk
& $adb reverse tcp:4000 tcp:4000

Write-Host "=== 3. Running All 10 Maestro Native E2E Flows ===" -ForegroundColor Cyan
Get-ChildItem "z:\Brands\Web_data\Ev8nts App\.maestro\*.yaml" | Sort-Object Name | ForEach-Object {
    Write-Host "--> Running $($_.Name)" -ForegroundColor Green
    & $maestro test $_.FullName --format junit --output "$outDir\$($_.BaseName).xml"
}

Write-Host "=== 4. Checking ReactNativeJS / AndroidRuntime Errors ===" -ForegroundColor Cyan
& $adb logcat -d ReactNativeJS:E AndroidRuntime:E *:S > "$outDir\logcat_errors.txt"
Write-Host "Done! Evidence saved in: $outDir" -ForegroundColor Green

# Launch EV8NT Android Emulator, Install Latest APK, and Configure Live API
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$adb = "$sdk\platform-tools\adb.exe"
$emu = "$sdk\emulator\emulator.exe"
$apk = "z:\Brands\Web_data\Ev8nts App\releases\ev8nt-dev-preview-android.apk"

Write-Host "=== 1. Checking Emulator Hardware Acceleration ===" -ForegroundColor Cyan
& $emu -accel-check

Write-Host "=== 2. Checking Connected Devices / Booting bnz_one_pixel ===" -ForegroundColor Cyan
$devices = & $adb devices
if ($devices -notmatch "\tdevice") {
    Start-Process -FilePath $emu -ArgumentList "-avd bnz_one_pixel -no-audio -no-boot-anim"
    Write-Host "Waiting for emulator/device to come online..."
    & $adb wait-for-device
    do {
        Start-Sleep -Seconds 3
        $boot = (& $adb shell getprop sys.boot_completed).Trim()
    } while ($boot -ne "1")
}

Write-Host "=== 3. Installing Latest EV8NT Android APK ===" -ForegroundColor Cyan
& $adb install -r $apk

Write-Host "=== 4. Forwarding Localhost Port 4000 (for USB-connected physical phones too) ===" -ForegroundColor Cyan
& $adb reverse tcp:4000 tcp:4000

Write-Host "=== 5. Launching EV8NT Native App ===" -ForegroundColor Cyan
& $adb shell monkey -p asia.thestorytellers.ev8nt -c android.intent.category.LAUNCHER 1

Write-Host ""
Write-Host "EV8NT Native App launched! Capture screenshot with:" -ForegroundColor Green
Write-Host "  & '$adb' exec-out screencap -p > ev8nt_android_live.png" -ForegroundColor Green

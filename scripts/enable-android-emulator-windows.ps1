# Run this script in an ELEVATED (Run as Administrator) PowerShell window
# AFTER enabling SVM Mode (AMD Virtualization) in your ASUS BIOS.

Write-Host "=== EV8NT Android Emulator Hardware Acceleration Setup ===" -ForegroundColor Cyan

# 1. Check CPU Firmware Virtualization
$cpu = Get-CimInstance -ClassName Win32_Processor
Write-Host "CPU: $($cpu.Name)"
Write-Host "VirtualizationFirmwareEnabled: $($cpu.VirtualizationFirmwareEnabled)"

if (-not $cpu.VirtualizationFirmwareEnabled) {
    Write-Host ""
    Write-Host "[ACTION REQUIRED - BIOS] Hardware virtualization (SVM Mode) is currently DISABLED in BIOS." -ForegroundColor Yellow
    Write-Host "1. Restart your PC and press DEL or F2 repeatedly to enter ASUS UEFI BIOS." -ForegroundColor Yellow
    Write-Host "2. Press F7 for Advanced Mode -> Advanced -> CPU Configuration." -ForegroundColor Yellow
    Write-Host "3. Set 'SVM Mode' to 'Enabled'." -ForegroundColor Yellow
    Write-Host "4. Press F10 -> Save Changes & Reset." -ForegroundColor Yellow
    Write-Host "5. After Windows boots back, re-run this script as Administrator." -ForegroundColor Yellow
    Write-Host ""
}

# 2. Enable Windows Hypervisor Platform & Virtual Machine Platform
Write-Host "Enabling Windows Hypervisor Platform and Virtual Machine Platform..." -ForegroundColor Cyan
Enable-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform -All -NoRestart
Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -All -NoRestart

# 3. Verify Emulator Acceleration Check
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
Write-Host "Running Android Emulator acceleration check..." -ForegroundColor Cyan
& "$sdk\emulator\emulator.exe" -accel-check

# 4. Also open inbound Windows Firewall rule for EV8NT API on port 4000 (for physical phone LAN testing)
Write-Host "Allowing TCP port 4000 (Private LAN) for physical Android phone testing..." -ForegroundColor Cyan
New-NetFirewallRule -DisplayName "EV8NT Dev API 4000" -Direction Inbound -Protocol TCP -LocalPort 4000 -Action Allow -Profile Private -ErrorAction SilentlyContinue | Out-Null

Write-Host ""
Write-Host "Done! If Windows asked for a reboot, restart once and then run:" -ForegroundColor Green
Write-Host "  scripts\launch-ev8nt-emulator.ps1" -ForegroundColor Green

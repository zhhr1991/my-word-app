$ErrorActionPreference = 'Stop'

Write-Host 'Installing JavaScript dependencies...'
npm install

Write-Host 'Aligning Expo package versions...'
npx expo install --fix

Write-Host 'Generating native Android project...'
npx expo prebuild --clean --platform android

Write-Host 'Building installable debug APK...'
Push-Location android
try {
  .\gradlew.bat assembleDebug
} finally {
  Pop-Location
}

$apk = Join-Path $PSScriptRoot 'android\app\build\outputs\apk\debug\app-debug.apk'
if (Test-Path $apk) {
  Write-Host "APK created: $apk" -ForegroundColor Green
} else {
  throw 'Build finished but APK was not found at the expected path.'
}

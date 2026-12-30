@echo off
rem Abre o jogo em janela propria, que continua animando mesmo coberta por outras janelas.
set "NAV="
for %%P in ("%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe") do if not defined NAV if exist %%P set "NAV=%%~P"
if not defined NAV (start "" http://localhost:3210/ & exit /b)
start "" "%NAV%" --app=http://localhost:3210/ --user-data-dir="%LocalAppData%\RodaBraba" --window-size=560,1000 --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling --disable-features=CalculateNativeWinOcclusion

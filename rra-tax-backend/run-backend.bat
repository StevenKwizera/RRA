@echo off
setlocal enabledelayedexpansion
echo Starting RRA Tax Dashboard Backend...

set "PORT=5000"
for %%P in (5000 5001 5002 5003 5004 5005) do (
    netstat -ano | findstr /R /C:":%%P .*LISTENING" >nul
    if errorlevel 1 (
        set "PORT=%%P"
        goto :port_found
    )
)

:port_found
echo Using port !PORT!
mvn spring-boot:run -Dspring-boot.run.arguments=--server.port=!PORT!
pause

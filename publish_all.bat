@echo off
echo ==========================================
echo   ZYRO SAAS FULL PUBLISH SCRIPT
echo ==========================================
echo.

echo [1/3] Building API (Backend)...
cd backend\CRMCommerce.API
dotnet publish -c Release -o ..\..\deploy\api
if %ERRORLEVEL% neq 0 (
    echo [ERROR] API Build Failed!
    pause
    exit /b %ERRORLEVEL%
)
cd ..\..
echo API Build Successful! Output to deploy\api\
echo.

echo [2/3] Building Commerce Website...
cd commerce-website
call npm install
call npm run build
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Commerce Website Build Failed!
    pause
    exit /b %ERRORLEVEL%
)
cd ..
echo Copying Commerce Website to deploy\demo6...
robocopy commerce-website\dist deploy\demo6 /E /IS /IT /PURGE /XD deploy\demo6\ca /XF deploy\demo6\web.config
echo Commerce Website Build Successful!
echo.

echo [3/3] Building Company Admin (CA)...
cd frontend
call npm install
call npm run build:ca
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Company Admin Build Failed!
    pause
    exit /b %ERRORLEVEL%
)
cd ..
echo Copying Company Admin to deploy\demo6\ca...
robocopy frontend\dist deploy\demo6\ca /E /IS /IT /PURGE /XF deploy\demo6\ca\web.config
echo Company Admin Build Successful!
echo.

echo ==========================================
echo   ALL BUILDS COMPLETE SUCCESSFULLY!
echo ==========================================
echo Ready to upload:
echo - deploy\demo6\      (Website + CA)
echo - deploy\api\        (.NET Backend)
pause

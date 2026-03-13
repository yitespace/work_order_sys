@echo off
chcp 65001 >nul
echo ============================================
echo Work Order System Database Initialization
echo ============================================
echo.

REM Try with password 'root'
echo Executing database initialization...
mysql -u root -proot < server\db\create_tables.sql 2>nul
if %errorlevel% equ 0 (
    echo.
    echo [OK] Database initialized successfully!
    echo.
    echo Default admin account:
    echo   Username: admin
    echo   Password: admin123
    goto :end
)

REM Try without password
echo Trying without password...
mysql -u root < server\db\create_tables.sql 2>nul
if %errorlevel% equ 0 (
    echo.
    echo [OK] Database initialized successfully!
    echo.
    echo Default admin account:
    echo   Username: admin
    echo   Password: admin123
    goto :end
)

echo.
echo [ERROR] Database initialization failed
echo.
echo Please check:
echo 1. MySQL is installed and running
echo 2. MySQL username/password is correct
echo.

:end
pause

@echo off
echo Installing dependencies...
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo Failed to install dependencies.
    pause
    exit /b %errorlevel%
)

echo Generating mock data...
python generate_mock_data.py
if %errorlevel% neq 0 (
    echo Failed to generate mock data.
    pause
    exit /b %errorlevel%
)

echo Starting application...
streamlit run app.py
pause

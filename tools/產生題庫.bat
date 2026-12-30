@echo off
cd /d "%~dp0"
py -3 make_puzzles.py
if errorlevel 1 pause

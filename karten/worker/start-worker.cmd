@echo off
cd /d "%~dp0"
title Wortkarten worker
node wk-worker.mjs
pause

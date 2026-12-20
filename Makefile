.PHONY: help setup dev test build clean package

BACKEND_PORT ?= 8010
FRONTEND_PORT ?= 5173

help:
	@echo "Mini8085C Compiler Studio"
	@echo "  make setup    Install Python and npm dependencies"
	@echo "  make dev      Start backend and frontend (safe if already running)"
	@echo "  make test     Run backend and frontend tests"
	@echo "  make build    Production frontend build"
	@echo "  make clean    Remove generated caches and build output"
	@echo "  make package  Create Mini8085C-Submission.zip"

setup:
	python3 -m pip install -r backend/requirements.txt
	cd frontend && npm install

dev:
	BACKEND_PORT=$(BACKEND_PORT) FRONTEND_PORT=$(FRONTEND_PORT) ./start.sh

test:
	cd backend && python3 -m pytest -q
	cd frontend && npm run typecheck && npm run lint && npm test

build:
	cd frontend && npm run build

clean:
	rm -rf frontend/dist .pytest_cache backend/.pytest_cache .dev Mini8085C-Submission.zip
	rm -rf backend/app/__pycache__ backend/app/*/__pycache__ backend/tests/__pycache__

package: clean
	bash scripts/package.sh

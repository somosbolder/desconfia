# =============================================================================
# DesconfIA Makefile
# =============================================================================
# Run 'make help' to see available commands, or just 'make'.
# =============================================================================

# --- Project Configuration ---
PROJECT_NAME = desconfia

# --- Tooling Variables ---
DC         = docker compose
PKG        = npm
DC_DEV     = -f compose.development.yaml
DC_STAGING = -f compose.staging.yaml
DC_PROD    = -f compose.production.yaml

# Mount points of the dev node_modules volumes. Docker creates missing ones as root.
DEV_MOUNTS = node_modules front/node_modules back/node_modules

# Host user the dev containers run as, so files on the bind mount keep the host owner.
# Rootless Docker maps container root to the host user, so the container runs as root there.
ROOTLESS := $(shell docker info --format '{{.SecurityOptions}}' 2>/dev/null | grep -q rootless && echo 1)
ifeq ($(ROOTLESS),1)
export HOST_UID := 0
export HOST_GID := 0
else
export HOST_UID := $(shell id -u)
export HOST_GID := $(shell id -g)
endif

# --- Default Target ---
.DEFAULT_GOAL := help

# --- Phony Declarations ---
.PHONY: install setup sync local-all local-front development-up development-front development-back development-down development-build development-build-front development-build-back development-logs development-ps development-shell-front development-shell-back development-restart development-reset staging-up staging-down staging-logs staging-ps staging-shell-front production-up production-down production-logs production-ps production-shell-front production-build lint test test-e2e db-migrate db-migrate-create db-migrate-revert clean deep-clean clean-images help up down logs

# =============================================================================
# Setup & Installation
# =============================================================================

install: ## Install dependencies
	@echo "Installing dependencies with $(PKG)..."
	@$(PKG) ci

setup: install ## Initial project setup
	@echo "Setup complete. You can now run:"
	@echo "  make up          - Start local development (Docker)"
	@echo "  make local-all   - Start local development (Turbo)"

sync: ## Reinstall node_modules (fix conflicts)
	@echo "Syncing node_modules..."
	@echo "Removing existing node_modules..."
	@rm -rf node_modules front/node_modules back/node_modules
	@echo "Reinstalling with $(PKG)..."
	@$(PKG) ci
	@echo "Sync complete. node_modules are now aligned with host."

# =============================================================================
# Native Development
# =============================================================================

local-all: install ## Run all workspaces locally via Turbo
	@$(PKG) run dev

local-front: install ## Run ONLY front locally
	@$(PKG) run dev -- --filter=front

# =============================================================================
# Docker Development
# =============================================================================

development-up: ## Start all dev services (detached)
	@mkdir -p $(DEV_MOUNTS)
	@$(DC) $(DC_DEV) up --build -d

development-front: ## Start ONLY front via Docker
	@mkdir -p $(DEV_MOUNTS)
	@$(DC) $(DC_DEV) up --build front -d

development-back: ## Start ONLY back and Postgres via Docker
	@mkdir -p $(DEV_MOUNTS)
	@$(DC) $(DC_DEV) up --build back -d

development-down: ## Stop dev containers
	@$(DC) $(DC_DEV) down

development-build: ## Build all dev images
	@$(DC) $(DC_DEV) build

development-build-front: ## Build front dev image
	@$(DC) $(DC_DEV) build front

development-build-back: ## Build back dev image
	@$(DC) $(DC_DEV) build back

development-logs: ## Follow dev container logs
	@$(DC) $(DC_DEV) logs -f

development-ps: ## List dev containers
	@$(DC) $(DC_DEV) ps

development-shell-front: ## Shell into front container
	@$(DC) $(DC_DEV) exec front sh

development-shell-back: ## Shell into back container
	@$(DC) $(DC_DEV) exec back sh

development-restart: ## Restart dev containers
	@$(DC) $(DC_DEV) restart

development-reset: ## Remove dev volumes and give root-owned files back to the host user
	@$(DC) $(DC_DEV) down -v
	@docker run --rm -v "$(CURDIR):/app" -w /app node:24.15.0-alpine \
		find . -path ./.git -prune -o -user root -exec chown $(HOST_UID):$(HOST_GID) {} +

# =============================================================================
# Staging
# =============================================================================

staging-up: ## Start staging stack (pulls latest from GHCR)
	@$(DC) $(DC_STAGING) up -d --pull always

staging-down: ## Stop staging stack
	@$(DC) $(DC_STAGING) down

staging-logs: ## Follow staging logs
	@$(DC) $(DC_STAGING) logs -f

staging-ps: ## List staging containers
	@$(DC) $(DC_STAGING) ps

staging-shell-front: ## Shell into staging front container
	@$(DC) $(DC_STAGING) exec front sh

# =============================================================================
# Production
# =============================================================================

production-up: ## Start production stack (pulls latest from GHCR)
	@$(DC) $(DC_PROD) up -d --pull always

production-down: ## Stop production stack
	@$(DC) $(DC_PROD) down

production-logs: ## Follow production logs
	@$(DC) $(DC_PROD) logs -f

production-ps: ## List production containers
	@$(DC) $(DC_PROD) ps

production-shell-front: ## Shell into production front container
	@$(DC) $(DC_PROD) exec front sh

production-build: ## Build nginx image for production
	@$(DC) $(DC_PROD) build

# =============================================================================
# QA & Tests
# =============================================================================

lint: ## Run Biome (lint + format)
	@$(PKG) run lint

test: ## Run tests via Turbo
	@$(PKG) run test

test-e2e: ## Run browser smoke tests against the game started by make up
	@$(PKG) run test:e2e --workspace front

# =============================================================================
# Database
# =============================================================================

db-migrate: ## Run pending migrations in the dev back container
	@$(DC) $(DC_DEV) exec back sh -c "cd /app/back && npm run migration:run"

db-migrate-create: ## Create an empty migration (NAME=MigrationName)
	@if [ -z "$(NAME)" ]; then echo "Usage: make db-migrate-create NAME=MigrationName"; exit 1; fi
	@$(DC) $(DC_DEV) exec back sh -c "cd /app/back && npm run migration:create -- src/core/database/migrations/$(NAME)"

db-migrate-revert: ## Revert the last migration in the dev back container
	@$(DC) $(DC_DEV) exec back sh -c "cd /app/back && npm run migration:revert"

# =============================================================================
# Cleanup
# =============================================================================

clean: ## Stop containers and remove volumes
	@$(DC) $(DC_DEV) down -v

deep-clean: clean clean-images ## Full cleanup (containers, volumes, images)
	@echo "Deep cleanup completed for $(PROJECT_NAME)"

clean-images: ## Remove project Docker images
	@echo "Removing $(PROJECT_NAME) project images..."
	@docker images --format '{{.Repository}}:{{.Tag}}' | grep "$(PROJECT_NAME)" | xargs -r docker rmi -f 2>/dev/null || true
	@docker images --format '{{.Repository}}:{{.Tag}}' | grep "<none>" | xargs -r docker rmi -f 2>/dev/null || true
	@echo "Project images removed."

# =============================================================================
# Aliases
# =============================================================================

up: development-up ## Alias for development-up
down: development-down ## Alias for development-down
logs: development-logs ## Alias for development-logs

# =============================================================================
# Help
# =============================================================================

help: ## Show this help message
	@echo "Usage: make [target]"
	@echo ""
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-24s\033[0m %s\n", $$1, $$2}'

.DEFAULT_GOAL := help
SHELL := /bin/bash
PREFIX ?= /Applications
DOCK ?= 0
BUILD_DIR := release-artifacts

.PHONY: help deps build verify icons fetch-tags app install stop dock uninstall run clean

help:
	@echo "Traxer — make targets"
	@echo "  make deps       npm ci"
	@echo "  make verify     biome + typecheck + tests + build"
	@echo "  make app        build Traxer.app in $(BUILD_DIR)/"
	@echo "  make install    install to $(PREFIX)/Traxer.app  (DOCK=1 adds a Dock icon)"
	@echo "  make dock       add/refresh the Dock icon for $(PREFIX)/Traxer.app"
	@echo "  make uninstall  remove $(PREFIX)/Traxer.app"
	@echo "  make stop       stop the managed host server cleanly"
	@echo "  make run        run the host API in development mode"
	@echo "  make clean      remove build output"
	@echo "Overrides: PREFIX=$$HOME/Applications DOCK=1"

deps:
	npm ci

build: deps
	npm run build

verify: deps
	npm run verify

icons:
	python3 scripts/generate-icons.py
	@if [ "$$(uname -s)" = "Darwin" ]; then python3 scripts/generate_icns.py; else echo "skipping .icns (macOS only)"; fi

fetch-tags:
	@git fetch --tags --quiet 2>/dev/null || true

app: icons build fetch-tags
	@VERSION=$$(git tag -l 'v[0-9]*' --sort=-v:refname | head -n1 | sed 's/^v//'); \
	 [ -n "$$VERSION" ] || VERSION=$$(node -p "require('./package.json').version"); \
	 echo "building Traxer.app $$VERSION"; \
	 python3 scripts/package_release.py "$$VERSION"

install: app
	PREFIX="$(PREFIX)" DOCK="$(DOCK)" bash scripts/install.sh "$(BUILD_DIR)/Traxer.app"

dock:
	bash scripts/dock.sh "$(PREFIX)/Traxer.app"

stop:
	bash scripts/stop.sh

uninstall: stop
	rm -rf "$(PREFIX)/Traxer.app"
	@echo "removed $(PREFIX)/Traxer.app (unpin the Dock icon via right-click if pinned)"

run:
	bun server/index.ts

clean:
	rm -rf "$(BUILD_DIR)" dist
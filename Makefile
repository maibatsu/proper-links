VERSION := $(shell node -p "require('./manifest.json').version")
ARCHIVE := proper-links-$(VERSION).zip

.PHONY: release clean

release:
	@echo "Building $(ARCHIVE)..."
	@zip -r $(ARCHIVE) \
		manifest.json \
		background.js \
		content.js \
		popup.js \
		popup.html \
		styles.css \
		icons/
	@echo "Done: $(ARCHIVE)"

clean:
	@rm -f proper-links-*.zip

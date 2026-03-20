{
	const originalAttributes = new WeakMap();

	let observer = null;
	let isExtensionActive = false;

	function stripUtmParams(href) {
		try {
			const url = new URL(href);
			const utmKeys = [...url.searchParams.keys()].filter(k => k.startsWith('utm_'));
			utmKeys.forEach(k => url.searchParams.delete(k));
			return url.toString();
		} catch {
			return href;
		}
	}

	function shouldModifyLink(link) {
		let url;
		try {
			url = new URL(link.href);
		} catch {
			return false;
		}

		if (url.protocol !== 'http:' && url.protocol !== 'https:') {
			return false;
		}

		// Skip pure same-page hash anchors (e.g. <a href="#section">)
		if (
			url.origin === location.origin &&
			url.pathname === location.pathname &&
			url.search === location.search &&
			url.hash !== ''
		) {
			return false;
		}

		return true;
	}

	function modifySingleLink(link) {
		if (link.hasAttribute('data-proper-link')) {
			return;
		}

		if (!shouldModifyLink(link)) {
			return;
		}

		originalAttributes.set(link, {
			target: link.getAttribute('target'),
			rel: link.getAttribute('rel'),
			href: link.getAttribute('href')
		});

		link.setAttribute('target', '_blank');

		const relSet = new Set(link.getAttribute('rel')
			?.split(' ')
			.filter(Boolean));

		relSet.add('noopener');
		relSet.add('noreferrer');
		link.setAttribute('rel', Array.from(relSet).join(' '));

		const cleanHref = stripUtmParams(link.href);
		if (cleanHref !== link.href) {
			link.setAttribute('href', cleanHref);
		}

		link.setAttribute('data-proper-link', 'true');
	}

	function revertSingleLink(link) {
		if (!link.hasAttribute('data-proper-link') || !originalAttributes.has(link)) {
			return;
		}

		const origAttrs = originalAttributes.get(link);

		['target', 'rel', 'href'].forEach(attr => {
			const value = origAttrs[attr];

			value != null
				? link.setAttribute(attr, value)
				: link.removeAttribute(attr);
		});

		originalAttributes.delete(link);
		link.removeAttribute('data-proper-link');
	}

	function revertAllLinks() {
		const links = document.querySelectorAll('a[data-proper-link]');
		links.forEach(revertSingleLink);
	}


	function modifyLinksInContainer(container) {
		if (!container?.querySelectorAll) {
			return;
		}

		if (container.matches('a[href]:not([data-proper-link])')) {
			modifySingleLink(container);
		}

		const links = container.querySelectorAll('a[href]:not([data-proper-link])');
		links.forEach(modifySingleLink);
	}

	function handleMutations(mutations) {
		mutations.forEach(mutation => {
			if (mutation.type === 'childList') {
				mutation.addedNodes.forEach(node => {
					if (node.nodeType === 1) {
						modifyLinksInContainer(node);
					}
				});
			}
		});
	}

	function checkAndApply(data) {
		const globalEnabled = data.globalEnabled !== false;
		const linkStylingEnabled = data.linkStylingEnabled === true;
		const disabledDomains = data.disabledDomains || [];
		const currentHost = window.location.hostname;

		const shouldBeActive = globalEnabled && !disabledDomains.includes(currentHost);

		document.documentElement.classList.toggle('proper-links-styled', shouldBeActive && linkStylingEnabled);

		if (shouldBeActive && !isExtensionActive) {
			if (!document.body) return;
			isExtensionActive = true;

			modifyLinksInContainer(document.body);

			if (!observer) {
				observer = new MutationObserver(handleMutations);
				observer.observe(document.body, { childList: true, subtree: true });
			}
		}

		else if (!shouldBeActive && isExtensionActive) {
			isExtensionActive = false;

			if (observer) {
				observer.disconnect();
				observer = null;
			}

			revertAllLinks();
		}
	}

	chrome.storage.local.get(['globalEnabled', 'disabledDomains', 'linkStylingEnabled'], checkAndApply);

	chrome.storage.onChanged.addListener((changes, area) => {
		if (area === 'local') {
			chrome.storage.local.get(['globalEnabled', 'disabledDomains', 'linkStylingEnabled'], checkAndApply);
		}
	});
}

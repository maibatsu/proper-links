document.addEventListener('DOMContentLoaded', async () => {
	const globalToggle = document.getElementById('globalToggle');
	const domainToggle = document.getElementById('domainToggle');
	const stylingToggle = document.getElementById('stylingToggle');
	const domainLabel = document.getElementById('domainLabel');

	let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

	let domain = '';
	let isDomainValid = false;

	try {
		const url = new URL(tab?.url);
		domain = url.hostname;
		isDomainValid = !!domain && (url.protocol === 'http:' || url.protocol === 'https:');
	} catch {
	}

	if (!isDomainValid) {
		domainLabel.textContent = "Not available on this page";
		domainToggle.disabled = true;
	} else {
		domainLabel.textContent = domain;
	}

	const updateDomainToggleState = () => {
		const shouldDisable = !isDomainValid || !globalToggle.checked;
		domainToggle.disabled = shouldDisable;
	};

	let disabledDomains = [];

	chrome.storage.local.get(['globalEnabled', 'disabledDomains', 'linkStylingEnabled'], (data) => {
		globalToggle.checked = data.globalEnabled !== false;
		disabledDomains = data.disabledDomains || [];
		domainToggle.checked = !disabledDomains.includes(domain);
		stylingToggle.checked = data.linkStylingEnabled === true;
		updateDomainToggleState();
	});

	globalToggle.addEventListener('change', () => {
		chrome.storage.local.set({ globalEnabled: globalToggle.checked });
		updateDomainToggleState();
	});

	domainToggle.addEventListener('change', () => {
		if (domainToggle.checked) {
			disabledDomains = disabledDomains.filter(d => d !== domain);
		} else {
			if (!disabledDomains.includes(domain)) disabledDomains.push(domain);
		}
		chrome.storage.local.set({ disabledDomains });
	});

	stylingToggle.addEventListener('change', () => {
		chrome.storage.local.set({ linkStylingEnabled: stylingToggle.checked });
	});
});

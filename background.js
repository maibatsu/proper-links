{
	const DEFAULT_STATE = {
		globalEnabled: true,
		disabledDomains: [],
		linkStylingEnabled: false
	};

	async function getState() {
		const data = await chrome.storage.local.get(["globalEnabled", "disabledDomains", "linkStylingEnabled"]);

		return {
			globalEnabled: data.globalEnabled ?? DEFAULT_STATE.globalEnabled,
			disabledDomains: data.disabledDomains ?? DEFAULT_STATE.disabledDomains,
			linkStylingEnabled: data.linkStylingEnabled ?? DEFAULT_STATE.linkStylingEnabled
		};
	}

	async function setState(state) {
		await chrome.storage.local.set(state);
	}

	function updateBadge(enabled) {
		chrome.action.setIcon({
			path: {
				"16": "icons/main-icon.svg",
				"32": "icons/main-icon.svg",
				"64": "icons/main-icon.svg",
				"128": "icons/main-icon.svg",
			}
		});

		if (!enabled) {
			chrome.action.setBadgeText({ text: "OFF" });
			chrome.action.setBadgeBackgroundColor({ color: "#f44336" });
		} else {
			chrome.action.setBadgeText({ text: "" });
		}
	}

	async function toggleEnabled() {
		const state = await getState();
		const next = {
			...state,
			globalEnabled: !state.globalEnabled
		};

		await setState(next);
	}

	async function toggleSite(hostname) {
		const state = await getState();
		const set = new Set(state.disabledDomains);

		if (set.has(hostname)) {
			set.delete(hostname);
		} else {
			set.add(hostname);
		}

		const next = {
			...state,
			disabledDomains: [...set]
		};

		await setState(next);
	}


	chrome.runtime.onInstalled.addListener(async () => {
		const data = await chrome.storage.local.get(["globalEnabled", "disabledDomains", "linkStylingEnabled"]);
		if (data.globalEnabled === undefined || data.linkStylingEnabled === undefined) {
			await chrome.storage.local.set({ ...DEFAULT_STATE, ...data });
		}
		updateBadge(data.globalEnabled ?? DEFAULT_STATE.globalEnabled);
	});

	chrome.storage.onChanged.addListener((changes, area) => {
		if (area !== "local") {
			return
		};

		if (changes.globalEnabled) {
			updateBadge(changes.globalEnabled.newValue);
		}
	});

	chrome.runtime.onMessage.addListener((message) => {
		if (message.type === "toggleEnabled") {
			toggleEnabled();
		}

		if (message.type === "toggleSite" && message.hostname) {
			toggleSite(message.hostname);
		}
	});
}

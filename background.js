{
	const DEFAULT_STATE = {
		globalEnabled: true,
		disabledDomains: []
	};

	async function getState() {
		const data = await chrome.storage.local.get(["globalEnabled", "disabledDomains"]);

		return {
			globalEnabled: data.globalEnabled ?? DEFAULT_STATE.globalEnabled,
			disabledDomains: data.disabledDomains ?? DEFAULT_STATE.disabledDomains
		};
	}

	async function setState(state) {
		await chrome.storage.local.set(state);
	}

	function drawIconWithDot(size, img, enabled) {
		const canvas = document.createElement("canvas");
		canvas.width = size;
		canvas.height = size;
		const ctx = canvas.getContext("2d");

		ctx.drawImage(img, 0, 0, size, size);

		const dotRadius = Math.round(size * 0.14);
		const margin = Math.round(size * 0.03);

		ctx.beginPath();
		ctx.arc(size - dotRadius - margin, dotRadius + margin, dotRadius, 0, 2 * Math.PI);
		ctx.fillStyle = enabled ? "#4caf50" : "#f44336";
		ctx.fill();
		ctx.strokeStyle = "#ffffff";
		ctx.lineWidth = Math.max(1, Math.round(size * 0.04));
		ctx.stroke();

		return ctx.getImageData(0, 0, size, size);
	}

	function updateBadge(enabled) {
		const img = new Image();
		img.onload = () => {
			chrome.action.setIcon({
				imageData: {
					16: drawIconWithDot(16, img, enabled),
					32: drawIconWithDot(32, img, enabled),
					64: drawIconWithDot(64, img, enabled),
					128: drawIconWithDot(128, img, enabled),
				}
			}, () => {
				if (chrome.runtime.lastError) {
					console.error("Icon update failed", chrome.runtime.lastError.message);
				}
			});
		};
		img.onerror = () => console.error("Failed to load icon:", img.src);
		img.src = "icons/main-icon.svg";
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
		const data = await chrome.storage.local.get(["globalEnabled", "disabledDomains"]);
		if (data.globalEnabled === undefined) {
			await chrome.storage.local.set(DEFAULT_STATE);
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

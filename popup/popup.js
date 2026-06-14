const DEFAULT_NAME_CYCLE = [
	"🦊",
	"🐷",
	"🐮",
	"🐱",
	"🐸",
	"🐼",
	"🦝",
	"🦁",
	"🤖",
	"👾"
];

const DEFAULT_DOMAIN_THRESHOLD = 6;

function parseArray(str) {
	return str.split(",").map((s) => s.trim()).filter(Boolean);
}

function showStatus(id, msg, isError = false) {
	const el = document.getElementById(id);
	if (!el) return;
	clearTimeout(el._timer);
	el.textContent = msg;
	el.classList.toggle("error", isError);
	el._timer = setTimeout(() => {
		el.textContent = "";
		el.classList.remove("error");
	}, 3000);
}

async function loadValues() {
	try {
		const data = await browser.storage.local.get({
			nameCycle: DEFAULT_NAME_CYCLE,
			domainThreshold: DEFAULT_DOMAIN_THRESHOLD,
			useNameCycle: true,
			useDomainThreshold: true,
		});
		document.getElementById("name-cycle").value = data.nameCycle.join(", ");
		document.getElementById("domain-threshold").value = data.domainThreshold;
		document.getElementById("use-name-cycle").checked = data.useNameCycle;
		document.getElementById("use-domain-threshold").checked = data.useDomainThreshold;
	} catch (err) {
		console.error("Failed to load stored values:", err);
	}
}

function flashButton(btn, msg, isError) {
	const original = btn.textContent;
	btn.textContent = msg;
	btn.classList.toggle("btn-success", !isError);
	btn.classList.toggle("btn-error", isError);
	clearTimeout(btn._timer);
	btn._timer = setTimeout(() => {
		btn.textContent = original;
		btn.classList.remove("btn-success", "btn-error");
	}, 2000);
}

document.addEventListener("DOMContentLoaded", () => {
	document.getElementById("use-name-cycle").addEventListener("change", async (e) => {
		try {
			await browser.storage.local.set({ useNameCycle: e.target.checked });
		} catch {
			showStatus("name-status", "Failed to save.", true);
		}
	});

	document.getElementById("use-domain-threshold").addEventListener("change", async (e) => {
		try {
			await browser.storage.local.set({ useDomainThreshold: e.target.checked });
		} catch {
			showStatus("name-status", "Failed to save.", true);
		}
	});

	async function saveThreshold(value) {
		if (isNaN(value) || value < 1) return;
		await browser.storage.local.set({ domainThreshold: value });
	}

	document.getElementById("domain-threshold").addEventListener("change", async (e) => {
		const threshold = parseInt(e.target.value, 10);
		if (isNaN(threshold) || threshold < 1) {
			showStatus("name-status", "Threshold must be at least 1.", true);
			return;
		}
		await saveThreshold(threshold);
	});

	document.getElementById("threshold-dec").addEventListener("click", async () => {
		const input = document.getElementById("domain-threshold");
		const newVal = Math.max(1, (parseInt(input.value, 10) || 1) - 1);
		input.value = newVal;
		await saveThreshold(newVal);
	});

	document.getElementById("threshold-inc").addEventListener("click", async () => {
		const input = document.getElementById("domain-threshold");
		const newVal = (parseInt(input.value, 10) || 0) + 1;
		input.value = newVal;
		await saveThreshold(newVal);
	});

	document.getElementById("save-name").addEventListener("click", async () => {
		const btn = document.getElementById("save-name");
		const names = parseArray(document.getElementById("name-cycle").value);
		if (names.length === 0) {
			flashButton(btn, "Error: Cannot be empty.", true);
			return;
		}
		try {
			await browser.storage.local.set({ nameCycle: names, nameCycleIndex: 0 });
			flashButton(btn, "Saved!", false);
		} catch {
			flashButton(btn, "Failed to save.", true);
		}
	});

	loadValues();
});

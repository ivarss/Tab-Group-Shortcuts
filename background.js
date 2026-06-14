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

async function getNextCycleName() {
	const { nameCycle, nameCycleIndex } = await browser.storage.local.get({
		nameCycle: DEFAULT_NAME_CYCLE,
		nameCycleIndex: 0,
	});
	const name = nameCycle[nameCycleIndex % nameCycle.length];
	await browser.storage.local.set({ nameCycleIndex: (nameCycleIndex + 1) % nameCycle.length });
	return name;
}

function extractDomain(url) {
	try {
		const parts = new URL(url).hostname.split(".");
		return parts.length >= 2 ? parts[parts.length - 2] : parts[0];
	} catch {
		return null;
	}
}

browser.commands.onCommand.addListener(async (command) => {
	try {
		if (command === "group-selected-tabs") {
			const tabs = await browser.tabs.query({ highlighted: true, currentWindow: true });
			if (tabs.length === 0) return;
			const groupId = await browser.tabs.group({ tabIds: tabs.map((t) => t.id) });

			const { useDomainThreshold, useNameCycle, domainThreshold } = await browser.storage.local.get({
				useDomainThreshold: true,
				useNameCycle: true,
				domainThreshold: 6,
			});

			if (useDomainThreshold) {
				const tally = {};
				for (const tab of tabs) {
					const domain = extractDomain(tab.url);
					if (domain) tally[domain] = (tally[domain] ?? 0) + 1;
				}
				const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
				if (top && top[1] >= domainThreshold) {
					await browser.tabGroups.update(groupId, { title: top[0] });
					return;
				}
			}

			if (useNameCycle) {
				const name = await getNextCycleName();
				await browser.tabGroups.update(groupId, { title: name });
			}
			return;
		}

		if (command === "ungroup-selected-tabs") {
			const tabs = await browser.tabs.query({ highlighted: true, currentWindow: true });
			if (tabs.length === 0) return;
			await browser.tabs.ungroup(tabs.map((t) => t.id));
			return;
		}
	} catch (err) {
		console.error(`Command "${command}" failed:`, err);
	}
});

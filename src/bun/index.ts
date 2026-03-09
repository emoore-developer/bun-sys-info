import { BrowserWindow, Updater, defineElectrobunRPC } from "electrobun/bun";
import si from "systeminformation";
import type { AppRPCSchema, SystemInfo } from "../shared/rpc-schema";

const DEV_SERVER_PORT = 5173;
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;

async function getSystemInfo(): Promise<SystemInfo> {
	const [cpu, cpuLoad, mem, osInfo, fsSize, networkInterfaces, battery, graphics, cpuTemp] =
		await Promise.all([
			si.cpu(),
			si.currentLoad(),
			si.mem(),
			si.osInfo(),
			si.fsSize(),
			si.networkInterfaces(),
			si.battery(),
			si.graphics(),
			si.cpuTemperature(),
		]);

	const nets = Array.isArray(networkInterfaces) ? networkInterfaces : [networkInterfaces];

	return {
		cpu: {
			brand: cpu.brand,
			manufacturer: cpu.manufacturer,
			speed: cpu.speed,
			cores: cpu.cores,
			physicalCores: cpu.physicalCores,
			processors: cpu.processors,
		},
		cpuLoad: {
			currentLoad: cpuLoad.currentLoad,
			cpus: cpuLoad.cpus.map((c) => c.load),
		},
		memory: {
			total: mem.total,
			used: mem.used,
			free: mem.free,
			swapTotal: mem.swaptotal,
			swapUsed: mem.swapused,
		},
		os: {
			platform: osInfo.platform,
			distro: osInfo.distro,
			release: osInfo.release,
			arch: osInfo.arch,
			hostname: osInfo.hostname,
			uptime: si.time().uptime,
		},
		disk: fsSize.map((d) => ({
			fs: d.fs,
			type: d.type,
			mount: d.mount,
			size: d.size,
			used: d.used,
			available: d.available,
			use: d.use,
		})),
		network: nets
			.filter((n) => n.ip4 && !n.internal)
			.map((n) => ({
				iface: n.iface,
				ip4: n.ip4,
				ip6: n.ip6 || "",
				mac: n.mac,
				speed: n.speed,
			})),
		battery: {
			hasBattery: battery.hasBattery,
			percent: battery.percent,
			isCharging: battery.isCharging,
			timeRemaining: battery.timeRemaining,
		},
		gpu: graphics.controllers.map((g) => ({
			vendor: g.vendor,
			model: g.model,
			vram: g.vram ?? 0,
		})),
		cpuTemp: {
			main: cpuTemp.main,
			cores: cpuTemp.cores,
			max: cpuTemp.max,
			socket: cpuTemp.socket ?? [],
		},
	};
}

const rpc = defineElectrobunRPC<AppRPCSchema>("bun", {
	maxRequestTime: 10000,
	handlers: {
		requests: {
			getSystemInfo,
		},
	},
});

async function getMainViewUrl(): Promise<string> {
	const channel = await Updater.localInfo.channel();
	if (channel === "dev") {
		try {
			await fetch(DEV_SERVER_URL, { method: "HEAD" });
			console.log(`HMR enabled: Using Vite dev server at ${DEV_SERVER_URL}`);
			return DEV_SERVER_URL;
		} catch {
			console.log(
				"Vite dev server not running. Run 'bun run dev:hmr' for HMR support.",
			);
		}
	}
	return "views://mainview/index.html";
}

const url = await getMainViewUrl();

new BrowserWindow({
	title: "System Information",
	url,
	rpc,
	frame: {
		width: 768,
		height: 768,
		x: 200,
		y: 200,
	},
});

console.log("System Information app started!");

import type { ElectrobunRPCSchema, RPCSchema } from "electrobun/view";

export interface SystemInfo {
	cpu: {
		brand: string;
		manufacturer: string;
		speed: number;
		cores: number;
		physicalCores: number;
		processors: number;
	};
	cpuLoad: {
		currentLoad: number;
		cpus: number[];
	};
	memory: {
		total: number;
		used: number;
		free: number;
		swapTotal: number;
		swapUsed: number;
	};
	os: {
		platform: string;
		distro: string;
		release: string;
		arch: string;
		hostname: string;
		uptime: number;
	};
	disk: Array<{
		fs: string;
		type: string;
		mount: string;
		size: number;
		used: number;
		available: number;
		use: number;
	}>;
	network: Array<{
		iface: string;
		ip4: string;
		ip6: string;
		mac: string;
		speed: number | null;
	}>;
	battery: {
		hasBattery: boolean;
		percent: number;
		isCharging: boolean;
		timeRemaining: number;
	};
	gpu: Array<{
		vendor: string;
		model: string;
		vram: number;
	}>;
	cpuTemp: {
		main: number;
		cores: number[];
		max: number;
		socket: number[];
	};
}

export interface AppRPCSchema extends ElectrobunRPCSchema {
	bun: RPCSchema<{
		requests: {
			getSystemInfo: { params: void; response: SystemInfo };
		};
	}>;
	webview: RPCSchema<{
		requests: Record<never, never>;
	}>;
}

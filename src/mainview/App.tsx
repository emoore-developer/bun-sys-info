import { useState, useEffect, useCallback } from "react";
import { Electroview } from "electrobun/view";
import type { AppRPCSchema, SystemInfo } from "../shared/rpc-schema";

const rpc = Electroview.defineRPC<AppRPCSchema>({
	maxRequestTime: 10000,
	handlers: { requests: {} },
});

new Electroview({ rpc });

function formatBytes(bytes: number, decimals = 1): string {
	if (bytes === 0) return "0 B";
	const k = 1024;
	const sizes = ["B", "KB", "MB", "GB", "TB"];
	const i = Math.floor(Math.log(bytes) / Math.log(k));
	return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

function formatUptime(seconds: number): string {
	const d = Math.floor(seconds / 86400);
	const h = Math.floor((seconds % 86400) / 3600);
	const m = Math.floor((seconds % 3600) / 60);
	const parts = [];
	if (d > 0) parts.push(`${d}d`);
	if (h > 0) parts.push(`${h}h`);
	parts.push(`${m}m`);
	return parts.join(" ");
}

function UsageBar({ percent, color = "bg-blue-500" }: { percent: number; color?: string }) {
	const clamped = Math.min(100, Math.max(0, percent));
	const barColor =
		clamped > 85 ? "bg-red-500" : clamped > 60 ? "bg-yellow-500" : color;
	return (
		<div className="w-full bg-slate-700 rounded-full h-2">
			<div
				className={`${barColor} h-2 rounded-full transition-all duration-500`}
				style={{ width: `${clamped}%` }}
			/>
		</div>
	);
}

function StatCard({
	title,
	children,
}: {
	title: string;
	children: React.ReactNode;
}) {
	return (
		<div className="bg-slate-800 border border-slate-700 rounded-xl p-4 shadow-lg">
			<h3 className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-3">
				{title}
			</h3>
			{children}
		</div>
	);
}

function CpuCard({ info }: { info: SystemInfo }) {
	const load = info.cpuLoad.currentLoad;
	return (
		<StatCard title="CPU">
			<div className="text-sm text-slate-300 mb-1 truncate">
				{info.cpu.manufacturer} {info.cpu.brand}
			</div>
			<div className="flex items-center justify-between text-xs text-slate-400 mb-2">
				<span>{info.cpu.physicalCores}C / {info.cpu.cores}T</span>
				<span>{info.cpu.speed} GHz</span>
			</div>
			<div className="flex items-center gap-2 mb-1">
				<UsageBar percent={load} />
				<span className="text-sm font-mono text-blue-300 w-12 text-right">
					{load.toFixed(1)}%
				</span>
			</div>
			{info.cpuLoad.cpus.length > 0 && (
				<div className="grid gap-1 mt-2" style={{ gridTemplateColumns: `repeat(${Math.min(info.cpuLoad.cpus.length, 8)}, 1fr)` }}>
					{info.cpuLoad.cpus.map((l, i) => (
						<div key={i} className="flex flex-col items-center gap-0.5">
							<div
								className="w-full bg-slate-700 rounded"
								style={{ height: 32 }}
								title={`Core ${i}: ${l.toFixed(1)}%`}
							>
								<div
									className={`w-full rounded transition-all duration-500 ${l > 85 ? "bg-red-500" : l > 60 ? "bg-yellow-500" : "bg-blue-500"}`}
									style={{ height: `${Math.max(4, l)}%`, marginTop: `${100 - Math.max(4, l)}%` }}
								/>
							</div>
							<span className="text-slate-500" style={{ fontSize: 9 }}>{i}</span>
						</div>
					))}
				</div>
			)}
		</StatCard>
	);
}

function MemoryCard({ info }: { info: SystemInfo }) {
	const { total, used, free, swapTotal, swapUsed } = info.memory;
	const ramPercent = (used / total) * 100;
	const swapPercent = swapTotal > 0 ? (swapUsed / swapTotal) * 100 : 0;
	return (
		<StatCard title="Memory">
			<div className="space-y-3">
				<div>
					<div className="flex justify-between text-xs text-slate-400 mb-1">
						<span>RAM</span>
						<span className="font-mono text-slate-300">
							{formatBytes(used)} / {formatBytes(total)}
						</span>
					</div>
					<div className="flex items-center gap-2">
						<UsageBar percent={ramPercent} />
						<span className="text-sm font-mono text-blue-300 w-12 text-right">
							{ramPercent.toFixed(1)}%
						</span>
					</div>
					<div className="text-xs text-slate-500 mt-1">
						{formatBytes(free)} free
					</div>
				</div>
				{swapTotal > 0 && (
					<div>
						<div className="flex justify-between text-xs text-slate-400 mb-1">
							<span>Swap</span>
							<span className="font-mono text-slate-300">
								{formatBytes(swapUsed)} / {formatBytes(swapTotal)}
							</span>
						</div>
						<div className="flex items-center gap-2">
							<UsageBar percent={swapPercent} color="bg-purple-500" />
							<span className="text-sm font-mono text-purple-300 w-12 text-right">
								{swapPercent.toFixed(1)}%
							</span>
						</div>
					</div>
				)}
			</div>
		</StatCard>
	);
}

function DiskCard({ info }: { info: SystemInfo }) {
	const disks = info.disk.filter((d) => d.size > 0).slice(0, 4);
	return (
		<StatCard title="Storage">
			<div className="space-y-3">
				{disks.map((d, i) => (
					<div key={i}>
						<div className="flex justify-between text-xs mb-1">
							<span className="text-slate-400 truncate max-w-[120px]" title={d.mount}>
								{d.mount}
							</span>
							<span className="font-mono text-slate-300">
								{formatBytes(d.used)} / {formatBytes(d.size)}
							</span>
						</div>
						<div className="flex items-center gap-2">
							<UsageBar percent={d.use} color="bg-cyan-500" />
							<span className="text-sm font-mono text-cyan-300 w-12 text-right">
								{d.use.toFixed(1)}%
							</span>
						</div>
						<div className="text-xs text-slate-500 mt-0.5">
							{d.fs} · {formatBytes(d.available)} free
						</div>
					</div>
				))}
			</div>
		</StatCard>
	);
}

function NetworkCard({ info }: { info: SystemInfo }) {
	return (
		<StatCard title="Network">
			{info.network.length === 0 ? (
				<p className="text-slate-500 text-sm">No active interfaces</p>
			) : (
				<div className="space-y-3">
					{info.network.map((n, i) => (
						<div key={i} className="border-t border-slate-700 first:border-0 pt-2 first:pt-0">
							<div className="text-sm font-medium text-slate-200 mb-1">{n.iface}</div>
							<div className="space-y-0.5">
								<div className="flex items-center gap-2 text-xs">
									<span className="text-slate-500 w-8">IPv4</span>
									<span className="font-mono text-blue-300">{n.ip4 || "—"}</span>
								</div>
								{n.ip6 && (
									<div className="flex items-center gap-2 text-xs">
										<span className="text-slate-500 w-8">IPv6</span>
										<span className="font-mono text-slate-400 truncate">{n.ip6}</span>
									</div>
								)}
								<div className="flex items-center gap-2 text-xs">
									<span className="text-slate-500 w-8">MAC</span>
									<span className="font-mono text-slate-400">{n.mac}</span>
								</div>
								{n.speed && (
									<div className="flex items-center gap-2 text-xs">
										<span className="text-slate-500 w-8">Link</span>
										<span className="text-slate-400">{n.speed} Mbps</span>
									</div>
								)}
							</div>
						</div>
					))}
				</div>
			)}
		</StatCard>
	);
}

function OsCard({ info }: { info: SystemInfo }) {
	return (
		<StatCard title="System">
			<div className="space-y-1.5">
				{[
					{ label: "Host", value: info.os.hostname },
					{ label: "OS", value: `${info.os.distro} ${info.os.release}` },
					{ label: "Arch", value: info.os.arch },
					{ label: "Platform", value: info.os.platform },
					{ label: "Uptime", value: formatUptime(info.os.uptime) },
				].map(({ label, value }) => (
					<div key={label} className="flex items-start gap-2 text-sm">
						<span className="text-slate-500 w-16 shrink-0">{label}</span>
						<span className="text-slate-200 font-mono break-all">{value}</span>
					</div>
				))}
			</div>
		</StatCard>
	);
}

function BatteryCard({ info }: { info: SystemInfo }) {
	const { hasBattery, percent, isCharging, timeRemaining } = info.battery;
	if (!hasBattery) return null;
	return (
		<StatCard title="Battery">
			<div className="flex items-center gap-4">
				<div className="text-3xl font-bold text-blue-300">{percent.toFixed(0)}%</div>
				<div className="flex-1">
					<UsageBar
						percent={percent}
						color={isCharging ? "bg-green-500" : "bg-blue-500"}
					/>
					<div className="text-xs text-slate-400 mt-1">
						{isCharging ? "Charging" : "Discharging"}
						{timeRemaining > 0 && ` · ${Math.floor(timeRemaining / 60)}h ${timeRemaining % 60}m remaining`}
					</div>
				</div>
			</div>
		</StatCard>
	);
}

function CpuTempCard({ info }: { info: SystemInfo }) {
	const { main, cores, max, socket } = info.cpuTemp;
	const noData = main <= 0 && cores.length === 0;

	function tempColor(t: number) {
		if (t <= 0) return "text-slate-500";
		if (t >= 90) return "text-red-400";
		if (t >= 70) return "text-orange-400";
		if (t >= 50) return "text-yellow-400";
		return "text-green-400";
	}

	function tempBarColor(t: number) {
		if (t >= 90) return "bg-red-500";
		if (t >= 70) return "bg-orange-500";
		if (t >= 50) return "bg-yellow-500";
		return "bg-green-500";
	}

	return (
		<StatCard title="CPU Temperature">
			{noData ? (
				<p className="text-slate-500 text-sm">
					No temperature data available
				</p>
			) : (
				<div className="space-y-3">
					<div className="flex items-center justify-between">
						<div>
							<div className="text-xs text-slate-400 mb-0.5">Package</div>
							<div className={`text-3xl font-bold font-mono ${tempColor(main)}`}>
								{main > 0 ? `${main.toFixed(1)}°C` : "—"}
							</div>
						</div>
						<div className="text-right">
							<div className="text-xs text-slate-400 mb-0.5">Max</div>
							<div className={`text-xl font-semibold font-mono ${tempColor(max)}`}>
								{max > 0 ? `${max.toFixed(1)}°C` : "—"}
							</div>
						</div>
					</div>

					{cores.length > 0 && (
						<div>
							<div className="text-xs text-slate-400 mb-2">Per-core</div>
							<div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
								{cores.map((t, i) => (
									<div key={i} className="flex items-center gap-2">
										<span className="text-slate-500 text-xs w-10 shrink-0">
											Core {i}
										</span>
										<div className="flex-1 bg-slate-700 rounded-full h-1.5">
											<div
												className={`${tempBarColor(t)} h-1.5 rounded-full transition-all duration-500`}
												style={{ width: `${Math.min(100, (t / 100) * 100)}%` }}
											/>
										</div>
										<span className={`text-xs font-mono w-14 text-right ${tempColor(t)}`}>
											{t > 0 ? `${t.toFixed(1)}°C` : "—"}
										</span>
									</div>
								))}
							</div>
						</div>
					)}

					{socket.length > 0 && (
						<div>
							<div className="text-xs text-slate-400 mb-1">Sockets</div>
							<div className="flex flex-wrap gap-2">
								{socket.map((t, i) => (
									<div
										key={i}
										className="bg-slate-700 rounded-lg px-3 py-1 text-xs"
									>
										<span className="text-slate-400">Socket {i}: </span>
										<span className={`font-mono ${tempColor(t)}`}>
											{t > 0 ? `${t.toFixed(1)}°C` : "—"}
										</span>
									</div>
								))}
							</div>
						</div>
					)}
				</div>
			)}
		</StatCard>
	);
}

function GpuCard({ info }: { info: SystemInfo }) {
	if (info.gpu.length === 0) return null;
	return (
		<StatCard title="GPU">
			<div className="space-y-2">
				{info.gpu.map((g, i) => (
					<div key={i} className="text-sm">
						<div className="text-slate-200">{g.vendor} {g.model}</div>
						{g.vram > 0 && (
							<div className="text-xs text-slate-400 mt-0.5">{g.vram} MB VRAM</div>
						)}
					</div>
				))}
			</div>
		</StatCard>
	);
}

export default function App() {
	const [info, setInfo] = useState<SystemInfo | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
	const [refreshing, setRefreshing] = useState(false);

	const fetchInfo = useCallback(async () => {
		setRefreshing(true);
		try {
			const data = await rpc.request.getSystemInfo();
			setInfo(data);
			setLastUpdated(new Date());
			setError(null);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to fetch system info");
		} finally {
			setRefreshing(false);
		}
	}, []);

	useEffect(() => {
		fetchInfo();
		const interval = setInterval(fetchInfo, 3000);
		return () => clearInterval(interval);
	}, [fetchInfo]);

	return (
		<div className="min-h-screen bg-slate-900 text-slate-100 font-sans">
			<header className="bg-slate-800 border-b border-slate-700 px-6 py-3 flex items-center justify-between sticky top-0 z-10">
				<div className="flex items-center gap-3">
					<div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
					<h1 className="text-lg font-semibold text-white tracking-tight">
						System Monitor
					</h1>
				</div>
				<div className="flex items-center gap-4">
					{lastUpdated && (
						<span className="text-xs text-slate-400">
							Updated {lastUpdated.toLocaleTimeString()}
						</span>
					)}
					<button
						onClick={fetchInfo}
						disabled={refreshing}
						className="text-xs px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
					>
						{refreshing ? "Refreshing..." : "Refresh"}
					</button>
				</div>
			</header>

			<main className="p-6">
				{error && (
					<div className="mb-4 p-3 rounded-lg bg-red-900/50 border border-red-700 text-red-300 text-sm">
						{error}
					</div>
				)}

				{!info ? (
					<div className="flex items-center justify-center h-64">
						<div className="text-slate-400 text-sm">Loading system information...</div>
					</div>
				) : (
					<div className="space-y-4">
						<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
							<CpuCard info={info} />
							<CpuTempCard info={info} />
							<MemoryCard info={info} />
						</div>

						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<DiskCard info={info} />
							<NetworkCard info={info} />
						</div>

						<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
							<OsCard info={info} />
							{info.battery.hasBattery && <BatteryCard info={info} />}
							{info.gpu.length > 0 && <GpuCard info={info} />}
						</div>
					</div>
				)}
			</main>
		</div>
	);
}

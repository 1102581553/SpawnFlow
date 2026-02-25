// SpawnFlow - 基于TPS动态调节实体生成的插件

let eventCount = 0;
let startTime = Date.now();
const SAMPLE_SIZE = 100; // 扩大采样窗口，约5秒，TPS读数更稳定
let lastTps = null;

function getElapsedMilliseconds() {
    return Date.now() - startTime;
}

function calculateTps() {
    const elapsedMs = getElapsedMilliseconds();
    if (elapsedMs > 0) {
        return Math.min(SAMPLE_SIZE / (elapsedMs / 1000), 20);
    }
    return 20;
}

function getTpsInfo() {
    return lastTps === null ? '采样中...' : lastTps.toFixed(2);
}

function updateTpsInfo() {
    eventCount++;
    if (eventCount >= SAMPLE_SIZE) {
        lastTps = calculateTps();
        eventCount = 0;
        startTime = Date.now();
    }
}

function onTick() {
    updateTpsInfo();
    return false;
}

/**
 * sigmoid 曲线计算拦截概率
 * center=10 让曲线覆盖整个 0~20 区间
 * k=0.3 保持平缓过渡
 */
function calcBlockChance(tps) {
    const center = 10;
    const k = 0.3;
    return 1 / (1 + Math.exp(k * (tps - center)));
}

const SPAWN_WHITELIST = new Set([
    "minecraft:villager",
    "minecraft:wandering_trader",
    "minecraft:iron_golem",
]);

mc.listen("onTick", onTick);

mc.listen("onMobTrySpawn", (typeName, pos) => {
    if (SPAWN_WHITELIST.has(typeName)) return;

    const tps = lastTps === null ? 20 : lastTps;
    const blockChance = calcBlockChance(tps);

    if (Math.random() < blockChance) {
        return false;
    }
});

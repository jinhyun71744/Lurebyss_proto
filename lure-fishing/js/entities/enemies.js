const DEFAULTS = {
	width: 28,
	height: 18,
	threshold: 60,
	chaseSpeed: 90,
	patrolSpeed: 40,
	patrolRangeTiles: 4,
	detectionRadius: 220,
	eyeColor: "#7ec8ff",
	type: "normal",
};

function toWorld(value, tileSize) {
	return value * tileSize;
}

function overlaps(a, b) {
	return (
		a.x < b.x + b.w &&
		a.x + a.w > b.x &&
		a.y < b.y + b.h &&
		a.y + a.h > b.y
	);
}

function createEnemy(def, spawn, tileSize) {
	const tileX = typeof spawn.x === "number" ? spawn.x : spawn[0];
	const tileY = typeof spawn.y === "number" ? spawn.y : spawn[1];
	const patrolRangeTiles =
		typeof spawn.patrolRange === "number"
			? spawn.patrolRange
			: DEFAULTS.patrolRangeTiles;

	return {
		id: def.id,
		type: def.type || DEFAULTS.type,
		x: toWorld(tileX, tileSize),
		y: toWorld(tileY, tileSize),
		w: def.width || DEFAULTS.width,
		h: def.height || DEFAULTS.height,
		vx: def.patrolSpeed || DEFAULTS.patrolSpeed,
		vy: 0,
		state: "patrol",
		threshold: def.threshold ?? DEFAULTS.threshold,
		chaseSpeed: def.chaseSpeed || DEFAULTS.chaseSpeed,
		patrolSpeed: def.patrolSpeed || DEFAULTS.patrolSpeed,
		detectionRadius: def.detectionRadius || DEFAULTS.detectionRadius,
		eyeColor: def.eyeColor || DEFAULTS.eyeColor,
		originX: toWorld(tileX, tileSize),
		originY: toWorld(tileY, tileSize),
		patrolMin: toWorld(tileX, tileSize) - patrolRangeTiles * tileSize,
		patrolMax: toWorld(tileX, tileSize) + patrolRangeTiles * tileSize,
		facing: 1,
	};
}

function createEnemies(defs, spawns, tileSize) {
	const map = new Map(defs.map((def) => [def.id, def]));
	return (spawns || [])
		.map((spawn) => {
			const def = map.get(spawn.id);
			if (!def) {
				return null;
			}
			return createEnemy(def, spawn, tileSize);
		})
		.filter(Boolean);
}

function updateEnemies(enemies, player, detectionValue, dt, onPlayerDeath) {
	const playerRect = { x: player.x, y: player.y, w: player.w, h: player.h };

	enemies.forEach((enemy) => {
		const dx = player.x + player.w * 0.5 - (enemy.x + enemy.w * 0.5);
		const dy = player.y + player.h * 0.5 - (enemy.y + enemy.h * 0.5);
		const distSq = dx * dx + dy * dy;
		const radiusSq = enemy.detectionRadius * enemy.detectionRadius;

		if (detectionValue >= enemy.threshold && distSq <= radiusSq) {
			enemy.state = "chase";
		} else if (detectionValue < enemy.threshold - 10) {
			enemy.state = "patrol";
		}

		if (enemy.state === "chase") {
			enemy.vx = Math.sign(dx || enemy.facing) * enemy.chaseSpeed;
			enemy.vy = Math.sign(dy) * enemy.chaseSpeed;
		} else {
			if (enemy.x <= enemy.patrolMin) {
				enemy.vx = Math.abs(enemy.patrolSpeed);
			} else if (enemy.x + enemy.w >= enemy.patrolMax) {
				enemy.vx = -Math.abs(enemy.patrolSpeed);
			}

			const yDelta = enemy.originY - enemy.y;
			if (Math.abs(yDelta) <= 2) {
				enemy.y = enemy.originY;
				enemy.vy = 0;
			} else {
				enemy.vy = Math.sign(yDelta) * enemy.patrolSpeed;
			}
		}

		enemy.x += enemy.vx * dt;
		enemy.y += enemy.vy * dt;
		if (enemy.vx !== 0) {
			enemy.facing = Math.sign(enemy.vx);
		}

		const enemyRect = { x: enemy.x, y: enemy.y, w: enemy.w, h: enemy.h };
		if (overlaps(playerRect, enemyRect)) {
			onPlayerDeath();
		}
	});
}

function renderEnemies(context, enemies) {
	enemies.forEach((enemy) => {
		context.fillStyle = "#3a6ea5";
		context.fillRect(Math.round(enemy.x), Math.round(enemy.y), enemy.w, enemy.h);

		const eyeX = enemy.x + (enemy.facing >= 0 ? enemy.w - 6 : 4);
		const eyeY = enemy.y + 4;
		context.fillStyle = enemy.eyeColor || DEFAULTS.eyeColor;
		context.beginPath();
		context.arc(Math.round(eyeX), Math.round(eyeY), 3, 0, Math.PI * 2);
		context.fill();
	});
}

export { createEnemies, updateEnemies, renderEnemies };

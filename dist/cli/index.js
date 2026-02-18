import { createGame, runOneTurn, isGameOver, computeWinners, } from "../engine/game";
export function main() {
    const playerCount = 4; // simple local simulation with 4 bot players
    const state = createGame(playerCount);
    console.log(`Starting game ${state.gameId} with ${playerCount} players.`);
    let turn = 0;
    while (!isGameOver(state) && turn < 20) {
        turn += 1;
        console.log(`\n=== Turn ${turn} ===`);
        runOneTurn(state);
        for (const p of state.players) {
            console.log(`Player ${p.playerId} (${p.role.templateId}) - HP: ${p.role.currentHp}/${p.role.maxHp}, Hand: ${p.handCards.length}, Status: ${p.status}`);
        }
    }
    if (isGameOver(state)) {
        const winners = computeWinners(state);
        if (winners.length > 0) {
            console.log(`\nGame over. Winner(s): ${winners.join(", ")}`);
        }
        else {
            console.log("\nGame over. No winner (all dead).");
        }
    }
    else {
        console.log("\nSimulation ended (turn limit reached).");
    }
}

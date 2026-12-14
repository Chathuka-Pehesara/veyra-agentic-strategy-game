import { describe, expect, it } from 'vitest';
import {
  applyArmyAttack,
  applyArmyMove,
  createArmyMatch,
  endArmyTurn,
  getTroopLegalMoves,
  getTroopVisionSquares,
} from './armyEngine';
import {
  buildDefaultFormation,
  TROOP_CATALOG,
  validateFormation,
  type TroopTypeId,
} from './troops';

describe('100-Square Army Formation & Vision-Range Intercept Engine', () => {
  it('validates 20-square default formations and enforces maxPerArmy & unlock rules', () => {
    const south = buildDefaultFormation('SOUTH');
    const unlocked = new Set<TroopTypeId>(['INFANTRY', 'ARCHER', 'PIKEMAN']);

    expect(Object.keys(south)).toHaveLength(20);
    expect(validateFormation(south, unlocked, 'SOUTH').valid).toBe(true);

    // Locked troop rejected
    const withLocked = { ...south, sq_8_0: 'WARLORD' as TroopTypeId };
    expect(validateFormation(withLocked, unlocked, 'SOUTH').valid).toBe(false);

    // Unlock WARLORD (200 HP, maxPerArmy = 1): 1 allowed, 2 rejected
    unlocked.add('WARLORD');
    expect(validateFormation(withLocked, unlocked, 'SOUTH').valid).toBe(true);

    const twoWarlords = { ...withLocked, sq_8_1: 'WARLORD' as TroopTypeId };
    const twoRes = validateFormation(twoWarlords, unlocked, 'SOUTH');
    expect(twoRes.valid).toBe(false);
    expect(twoRes.errors[0]).toContain('Grand Warlord');
  });

  it('spawns 20v20 troops on 100-square board with correct HP tiers (100 to 200)', () => {
    const match = createArmyMatch();
    expect(match.board.nodes).toHaveLength(100);
    expect(match.units).toHaveLength(40);
    expect(TROOP_CATALOG.INFANTRY.maxHp).toBe(100);
    expect(TROOP_CATALOG.WARLORD.maxHp).toBe(200);
  });

  it('triggers automatic Vision-Range Intercept damage when crossing into enemy vision', () => {
    let match = createArmyMatch();
    // Place an enemy Archer (visionRange 3, atk 42) at sq_4_4 and our Infantry (100 HP) at sq_7_4
    const p1Infantry = match.units.find((u) => u.ownerId === 'p1' && u.troopId === 'INFANTRY')!;
    const p2Archer = match.units.find((u) => u.ownerId === 'p2' && u.troopId === 'ARCHER')!;
    p1Infantry.nodeId = 'sq_7_4';
    p2Archer.nodeId = 'sq_4_4';

    const vision = getTroopVisionSquares(match.board, p2Archer);
    expect(vision.has('sq_6_4')).toBe(true); // distance 2 <= visionRange 3

    const legalMoves = getTroopLegalMoves(match, p1Infantry.id);
    expect(legalMoves.has('sq_6_4')).toBe(true);

    // Move Infantry into sq_6_4 -> enters Archer's vision -> takes 42 intercept dmg!
    match = applyArmyMove(match, 'p1', p1Infantry.id, 'sq_6_4');
    const updatedInfantry = match.units.find((u) => u.id === p1Infantry.id)!;
    expect(updatedInfantry.hp).toBe(100 - TROOP_CATALOG.ARCHER.attack);
    expect(updatedInfantry.alive).toBe(true);
  });

  it('kills enemy troop via direct attack and detects army elimination victory', () => {
    let match = createArmyMatch();
    // Leave only 1 enemy unit alive at 30 HP within range of p1 unit
    for (const u of match.units) {
      if (u.ownerId === 'p2' && u.id !== 'p2_sq_1_4') u.alive = false;
    }
    const target = match.units.find((u) => u.id === 'p2_sq_1_4')!;
    target.nodeId = 'sq_6_4';
    target.hp = 30;

    const attacker = match.units.find((u) => u.ownerId === 'p1' && u.id === 'p1_sq_8_4')!;
    attacker.nodeId = 'sq_7_4';

    match = applyArmyAttack(match, 'p1', attacker.id, 'sq_6_4');
    expect(target.alive).toBe(true); // immutable: original unaffected
    expect(match.units.find((u) => u.id === target.id)!.alive).toBe(false);
    expect(match.status).toBe('FINISHED');
    expect(match.winnerPlayerId).toBe('p1');

    // End turn works on active match
    const activeMatch = createArmyMatch();
    const afterTurn = endArmyTurn(activeMatch, 'p1');
    expect(afterTurn.activePlayerId).toBe('p2');
  });
});

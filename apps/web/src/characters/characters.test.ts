import { describe, expect, it } from 'vitest';
import {
  CHARACTER_APPEARANCES,
  CHARACTER_IDS,
  type CharacterAnimationName,
} from './CharacterAppearance';
import { CharacterAnimator } from './CharacterAnimator';
import { CharacterFactory } from './CharacterFactory';

describe('Procedural Character System', () => {
  it('defines 4 distinct stylized fantasy characters with unique silhouettes and palettes', () => {
    expect(CHARACTER_IDS).toHaveLength(4);

    const headStyles = new Set(CHARACTER_IDS.map((id) => CHARACTER_APPEARANCES[id].headStyle));
    const armorStyles = new Set(CHARACTER_IDS.map((id) => CHARACTER_APPEARANCES[id].armorStyle));
    const accessoryStyles = new Set(
      CHARACTER_IDS.map((id) => CHARACTER_APPEARANCES[id].accessoryStyle)
    );
    const primaryColors = new Set(
      CHARACTER_IDS.map((id) => CHARACTER_APPEARANCES[id].palette.primary)
    );

    expect(headStyles.size).toBe(4);
    expect(armorStyles.size).toBe(4);
    expect(accessoryStyles.size).toBe(4);
    expect(primaryColors.size).toBe(4);
  });

  it('builds articulated CharacterModel rigs and reuses pooled geometries & materials', () => {
    const firstBatch = CHARACTER_IDS.map((id) => CharacterFactory.create(id));
    for (const model of firstBatch) {
      expect(model.joints.root.children.length).toBeGreaterThan(0);
      expect(model.joints.head.children.length).toBeGreaterThanOrEqual(3); // head + 2 eyes + headgear
    }

    const statsAfterFirst = CharacterFactory.poolStats;
    expect(statsAfterFirst.geometryCount).toBeGreaterThan(0);
    expect(statsAfterFirst.materialCount).toBeGreaterThan(0);

    // Creating a second batch of all 4 characters should reuse 100% of geometries & materials
    CHARACTER_IDS.map((id) => CharacterFactory.create(id));
    const statsAfterSecond = CharacterFactory.poolStats;
    expect(statsAfterSecond.geometryCount).toBe(statsAfterFirst.geometryCount);
    expect(statsAfterSecond.materialCount).toBe(statsAfterFirst.materialCount);
  });

  it('drives idle, walk, ability, and victory animations cleanly', () => {
    const model = CharacterFactory.create('BASTION');
    const animator = new CharacterAnimator(model, 0);

    const anims: CharacterAnimationName[] = ['idle', 'walk', 'ability', 'victory'];
    for (const anim of anims) {
      animator.update(1.25, 0.016, anim, false);
      if (anim === 'ability' || anim === 'victory') {
        expect(model.joints.auraRing.visible).toBe(true);
      } else {
        expect(model.joints.auraRing.visible).toBe(false);
      }
    }

    // Walk animation moves legs in opposite directions
    animator.update(0.2, 0.016, 'walk', false);
    expect(model.joints.leftLeg.rotation.x).toBeCloseTo(-model.joints.rightLeg.rotation.x, 5);
  });
});

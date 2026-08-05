import test from 'node:test';
import assert from 'node:assert/strict';

import { getCarriageFurnishingConfig } from '../src/config/carriageFurnishingConfig.js';
import {
    CARRIAGE_PASSENGER_DRAW_CALL_BUDGET,
    ZODIAC_FAMILIES,
    ZODIAC_TIERS,
    getCarriagePassengerConfig,
    getPassengerSpriteAtlasRect,
    getPassengerSpriteProfile,
    passengerPlacementOverlaps
} from '../src/config/carriagePassengerConfig.js';
import { buildPassengerSprite } from '../src/components/canvas/train/passengerGeometry.js';
import {
    getCarriageSeatAnchors,
    getCarriageSeatingBayPositions
} from '../src/utils/trainCarriageGeometry.js';

const carriage = (roomId, side, segmentIndex) => ({
    id: `carriage-${segmentIndex}`,
    segmentIndex,
    destination: roomId ? { roomId, side } : null,
    doors: roomId ? [{ side, relativeZ: -18 }] : []
});

const build = (config, lowDetail = false) => {
    const furnishing = getCarriageFurnishingConfig(config, { length: 32, lowDetail });
    return getCarriagePassengerConfig(config, {
        length: 32,
        lowDetail,
        reservedPlacements: furnishing.traces,
        standingClearancePlacements: [
            ...furnishing.shared,
            ...furnishing.traces,
            ...(furnishing.theme ? [furnishing.theme.placement] : [])
        ]
    });
};

test('shares the exact current seat bays and creates three anchors per bench', () => {
    const door = { side: 'left', relativeZ: -18 };
    assert.deepEqual(getCarriageSeatingBayPositions({ length: 32, door }), [9, -9]);
    assert.equal(getCarriageSeatAnchors({ length: 32, door }).length, 12);
    assert.deepEqual(getCarriageSeatingBayPositions({ length: 32, door: null }), [9, 0, -9]);
});

test('uses all zodiac signs as repeatable families, not fixed people', () => {
    assert.equal(ZODIAC_FAMILIES.length, 12);
    const people = Array.from({ length: 18 }, (_, index) => (
        build(carriage(index % 4 === 0 ? 'gallery' : null, 'left', index)).characters
    )).flat();
    assert.deepEqual(new Set(people.map(({ zodiac }) => zodiac)), new Set(ZODIAC_FAMILIES));
    const repeated = people.find((person, index) => people.some((candidate, otherIndex) => (
        otherIndex !== index
        && candidate.zodiac === person.zodiac
        && `${candidate.age}/${candidate.outfit}/${candidate.pose}` !== `${person.age}/${person.outfit}/${person.pose}`
    )));
    assert.ok(repeated);
});

test('assigns one deterministic paper-person tier variant to every zodiac family', () => {
    const rects = ZODIAC_FAMILIES.flatMap((_, zodiacIndex) => (
        [0, 1, 2].map((variant) => getPassengerSpriteAtlasRect(zodiacIndex, variant))
    ));
    assert.equal(new Set(rects.map((rect) => rect.join('/'))).size, 36);

    for (let index = 0; index < 12; index += 1) {
        build(carriage(index % 4 === 0 ? 'gallery' : null, 'left', index)).characters
            .forEach(({ tier, spriteVariant, spriteAtlasRect }) => {
                assert.equal(spriteAtlasRect.length, 4);
                assert.equal(tier, ZODIAC_TIERS[spriteVariant]);
            });
    }
});

test('calibrates every paper-person variant with its source facing and seated hip anchor', () => {
    const seatedAnchorYs = [];

    ZODIAC_FAMILIES.forEach((_, zodiacIndex) => {
        [0, 1, 2].forEach((variant) => {
            const spriteProfile = getPassengerSpriteProfile(zodiacIndex, variant);
            assert.ok([-1, 1].includes(spriteProfile.sourceFacing));
            if (variant === 2) {
                assert.equal(spriteProfile.seatAnchor, null);
            } else {
                assert.equal(spriteProfile.seatAnchor.length, 2);
                assert.ok(spriteProfile.seatAnchor[0] > 0 && spriteProfile.seatAnchor[0] < 1);
                assert.ok(spriteProfile.seatAnchor[1] >= 0.2 && spriteProfile.seatAnchor[1] <= 0.34);
                seatedAnchorYs.push(spriteProfile.seatAnchor[1]);
            }
        });
    });

    assert.ok(new Set(seatedAnchorYs).size >= 8);
});

test('faces seated sprites into the aisle and moves each calibrated hip inward on the cushion', () => {
    const verify = (side) => {
        const inward = side === 'left' ? 1 : -1;
        const seatInwardOffset = 0.8;
        const character = {
            id: `calibrated-${side}`,
            age: 'adult',
            build: 'medium',
            pose: 'reading',
            spriteAtlasRect: [0, 0, 1 / 6, 1 / 6],
            spriteProfile: {
                sourceFacing: -1,
                seatAnchor: [0.54, 0.32]
            },
            anchor: {
                side,
                posture: 'seated',
                position: [side === 'left' ? -2.82 : 2.82, -1.12, 4.5]
            }
        };
        const sprite = buildPassengerSprite(character);
        assert.ok(sprite.scale[1] <= 2.1);
        const localHipX = (character.spriteProfile.seatAnchor[0] - 0.5) * sprite.scale[0];
        const localHipY = (character.spriteProfile.seatAnchor[1] - 0.5) * sprite.scale[1];
        const cosY = Math.cos(sprite.rotation[1]);
        const sinY = Math.sin(sprite.rotation[1]);
        const worldHip = [
            sprite.position[0] + (localHipX * cosY),
            sprite.position[1] + localHipY,
            sprite.position[2] - (localHipX * sinY)
        ];
        const expectedHip = [
            character.anchor.position[0] + (inward * seatInwardOffset),
            character.anchor.position[1],
            character.anchor.position[2]
        ];

        assert.equal(Math.sign(sprite.scale[0]) * character.spriteProfile.sourceFacing, inward);
        worldHip.forEach((value, index) => {
            assert.ok(Math.abs(value - expectedHip[index]) < 1e-9);
        });
        assert.ok(Math.abs(Math.abs(worldHip[0]) - 2.82) < 0.9);
    };

    verify('left');
    verify('right');
});

test('doubles FULL and LOW density while keeping animation and draw calls within budget', () => {
    const config = carriage('gallery', 'left', 0);
    const full = build(config, false);
    const low = build(config, true);
    assert.ok(full.characters.length >= 16 && full.characters.length <= 24);
    assert.ok(low.characters.length >= 8 && low.characters.length <= 12);
    assert.equal(full.animatedCharacters.length, 1);
    assert.equal(low.animatedCharacters.length, 0);
    assert.deepEqual(CARRIAGE_PASSENGER_DRAW_CALL_BUDGET, { full: 6, low: 2 });
    assert.equal(full.drawCalls, 6);
    assert.equal(low.drawCalls, 2);
});

test('is deterministic and prevents exact adjacent duplicates', () => {
    const config = carriage('studio', 'right', 1);
    const first = build(config).characters;
    const remount = build(config).characters;
    assert.deepEqual(remount, first);
    first.slice(1).forEach((person, index) => {
        const previous = first[index];
        assert.notEqual(
            `${person.zodiac}/${person.age}/${person.outfit}/${person.pose}`,
            `${previous.zodiac}/${previous.age}/${previous.outfit}/${previous.pose}`
        );
    });
});

test('uses the exact medium theme association formula', () => {
    ['gallery', 'studio', 'about', 'contact'].forEach((roomId, index) => {
        const full = build(carriage(roomId, index % 2 ? 'right' : 'left', index));
        const low = build(carriage(roomId, index % 2 ? 'right' : 'left', index), true);
        assert.equal(
            full.characters.filter(({ themeLinked }) => themeLinked).length,
            Math.min(4, Math.max(2, Math.round(full.characters.length * 0.3)))
        );
        assert.equal(
            low.characters.filter(({ themeLinked }) => themeLinked).length,
            Math.min(2, Math.max(1, Math.round(low.characters.length * 0.3)))
        );
    });
    assert.equal(build(carriage(null, null, 9)).characters.some(({ themeLinked }) => themeLinked), false);
});

test('pairs every child with an adult in the same seating bay', () => {
    for (let index = 0; index < 12; index += 1) {
        const people = build(carriage(index % 4 === 0 ? 'about' : null, 'left', index)).characters;
        people.filter(({ age }) => age === 'child').forEach((child) => {
            assert.ok(people.some((adult) => (
                adult.anchor.bayId === child.anchor.bayId
                && Math.abs(adult.anchor.seatIndex - child.anchor.seatIndex) === 1
                && adult.age === 'adult'
                && adult.pose === 'caring-companion'
            )));
        });
    }
});

test('builds deterministic cross-aisle and standing interaction tableaux', () => {
    for (let index = 0; index < 12; index += 1) {
        const people = build(carriage(null, null, index)).characters;
        const scenes = people.filter(({ interactionId }) => interactionId).reduce((groups, person) => {
            const members = groups.get(person.interactionId) ?? [];
            groups.set(person.interactionId, [...members, person]);
            return groups;
        }, new Map());
        assert.ok(scenes.size >= 2);
        scenes.forEach((members) => assert.equal(members.length, 2));

        const seatedScene = [...scenes.entries()].find(([interactionId]) => (
            interactionId.startsWith('cross-aisle-exchange-')
        ))?.[1];
        assert.ok(seatedScene);
        assert.notEqual(seatedScene[0].anchor.side, seatedScene[1].anchor.side);
        assert.equal(seatedScene[0].anchor.position[2], seatedScene[1].anchor.position[2]);

        const aisleScene = [...scenes.values()].find((members) => (
            members.every(({ anchor }) => anchor.zone === 'aisle')
        ));
        assert.ok(aisleScene);
        assert.equal(
            people.filter(({ anchor }) => anchor.posture === 'standing')
                .every(({ interactionId }) => Boolean(interactionId)),
            true
        );
        aisleScene.forEach(({ anchor }) => {
            assert.ok(Math.abs(anchor.position[0]) >= 0.7);
            assert.ok(Math.abs(anchor.position[0]) <= 1);
        });
    }
});

test('keeps passengers out of occupied trace seats', () => {
    const config = carriage('gallery', 'left', 0);
    const furnishing = getCarriageFurnishingConfig(config, { length: 32, lowDetail: false });
    const result = build(config);
    result.characters.forEach(({ anchor }) => {
        assert.equal(furnishing.traces.some((trace) => passengerPlacementOverlaps(anchor, trace)), false);
    });
});

test('uses deterministic FULL standing interactions in the aisle and none in LOW', () => {
    let standingSeen = false;
    for (let index = 0; index < 12; index += 1) {
        const config = carriage(index % 4 === 0 ? 'gallery' : null, 'left', index);
        const full = build(config);
        const low = build(config, true);
        const standing = full.characters.filter(({ anchor }) => anchor.posture === 'standing');
        standingSeen ||= standing.length > 0;
        assert.ok(standing.length >= 4 && standing.length <= 16);
        assert.ok(standing.some(({ anchor }) => anchor.zone === 'aisle'));
        standing.forEach((person) => assert.ok(buildPassengerSprite(person).scale[1] <= 1.8));
        assert.equal(low.characters.some(({ anchor }) => anchor.posture === 'standing'), false);
    }
    assert.equal(standingSeen, true);
});

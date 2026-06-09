---
name: Astralis hero classes
description: The 7 hero classes, their character art filenames, and why Chronomancer replaced Tank
---

7 hero classes defined in `artifacts/api-server/src/lib/game-constants.ts`:

| Class | Emoji | Art file |
|---|---|---|
| Warrior | ⚔️ | none |
| Arcane Mage | 🔮 | arcane-mage-male.jpeg / arcane-mage-female.jpeg |
| Crystal Archer | 🏹 | crystal-archer-male.jpeg / crystal-archer-female.jpeg |
| Crystalforged | 💎 | crystalforged.jpeg |
| Shadow Rogue | 🌑 | none |
| Draconid Warlord | 🐉 | draconid-warlord.jpeg |
| Chronomancer | ⏳ | chronomancer-male.jpeg / chronomancer-female.jpeg |

Art lives in `artifacts/api-server/public/classes/` and is served at `/public/classes/<filename>`.

**Why:** User provided character art from Magic Wizard World that showed Chronomancer (Timeweaver/Healer) as an actual class. Replaced the generic "Tank" slot with Chronomancer since Crystalforged already fills the tank role.

**How to apply:** When adding new classes, add to HERO_CLASSES array in game-constants.ts, copy art to public/classes/, and reference the filename in the `image` field.

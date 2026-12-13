WAR WORD BATTLE V8.8.5 — PRIVACY / VOCABULARY UPDATE

- Legacy ww3 save is backed up to ww3_legacy_backup and migrated once into an account-scoped localStorage key. Existing progress, tokens, XP, and non-kit inventory are retained.
- Player state is separated by Telegram user ID when available, otherwise by a browser guest profile. This is client-side separation, not server-verified account authentication.
- Black Kit and White Kit were removed from shop, inventory, daily wheel, AI battle, online battle, and network payloads.
- Online room/battle messages no longer expose armor or inventory fields.
- words.json and words.csv contain exactly 15,000 unique English headwords. Original 132 entries retain their existing Uzbek/Russian translations and IDs. Additional entries are reference-only placeholders pending reviewed Uzbek/Russian translations and are excluded from quizzes to avoid teaching false translations.
- Game quizzes use only fully translated playable words.

Vocabulary source: TextBlob bundled English spelling-frequency list; original translations preserved from the supplied project. TextBlob project licence/attribution should be retained when redistributing the derived word list.

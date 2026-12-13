WAR WORD BATTLE V8.8.6 — UPDATE NOTES

Implemented:
- AI BOT rounds now request an actual model decision from POST /api/ai-opponent.
- The server keeps OPENAI_API_KEY private and applies a per-IP request limit.
- If the API key or AI service is unavailable, the interface clearly warns that the opponent is in local fallback mode; it does not claim the fallback is real AI.
- Flashcards redesigned with a 3D flip interaction, translation face, pronunciation, learned/review actions, and progress.
- Removed the daily prize wheel and spin menu entry.
- Daily tasks are based on real learning and completed battles.
- Achievements screen only marks achievements earned by the current local player profile.
- Results screen displays ranking positions 1–10 as unpopulated slots rather than inventing player names or scores.
- Removed any remaining black/white whale item references if present.
- Existing player localStorage state and inventory are not intentionally reset or cleared.

Required hosting configuration:
- OPENAI_API_KEY = your private OpenAI API key.
- Optional OPENAI_MODEL = chat model for AI Friend/Tutor.
- Optional OPENAI_BATTLE_MODEL = model used by the AI battle opponent (defaults to OPENAI_MODEL or gpt-4o-mini).

Important limitations:
- A real cross-player global leaderboard requires a shared persistent database and verified player identities. This source project has no database integration, so ranking rows are intentionally empty instead of showing fake players.
- Existing player saves are browser-local. This update does not migrate them to a cross-device account database.
- If OPENAI_API_KEY is missing, AI Battle uses a clearly-labelled local fallback, not a reasoning model.
- Full production testing requires installing dependencies and deploying with a valid API key.

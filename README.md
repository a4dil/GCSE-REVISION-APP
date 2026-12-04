# GCSE Revision (offline PWA)

## Put it on GitHub Pages (easiest from a computer)
1. Create a new GitHub repository, for example `gcse`.
2. Unzip, then "Add file > Upload files" and drag in the *contents* of the folder (keep the `js`, `vendor` and `icons` folders). Commit.
3. Settings > Pages > Deploy from a branch > `main` / `(root)` > Save.
4. After a minute or two, open `https://YOURNAME.github.io/gcse/` in Safari on your iPhone, while online.
5. Share > Add to Home Screen. Open it from the Home Screen icon once while still online.
6. In Add/Anki > Import & Backup, check it says the .apkg support files are saved (tap Download if not).
7. Test: turn on Aeroplane Mode, close the app and reopen it.

**Add your cards inside the Home Screen app, not the Safari tab.** iOS keeps their storage separate.
Export a backup weekly. Deleting the icon or clearing website data erases everything on the phone.

## Limits worth knowing
- **Offline marking is rule-based.** It looks for mark-scheme wording, values and units, rejects some common errors, and caps thin answers. It can reject a valid paraphrase, and it can be fooled. It is not an examiner.
- **Essays get a structure check, not a grade.** It looks for cues for PETA EACCR steps and needs you to tick every required step, including LIGHTBULB. Cues show a step is probably there, not that it is good.
- **The question bank is a starter set** (17 topics, 98 original questions), not the whole specification and not official past-paper material. Add your own, or import a JSON pack.
- Folder quizzes made from flashcards test recall only. Add exam and unfamiliar-context questions to make such a topic masterable.
- **.apkg import** uses JSZip (included) plus sql.js and fzstd, downloaded once from cdnjs and jsDelivr. Imported cards start as new (no scheduling history). Native image occlusion supports rectangles and ellipses (as boxes). Audio is not imported. If a very large deck fails, split it in Anki. If a new-format export fails, re-export with "Support older Anki versions" ticked.
- The AI Tutor is not what records mastery; only the offline quiz does.

## AI Tutor
Tutor & Settings > Settings: choose Gemini or OpenAI, paste your key, Save. "List models" shows what your key can use.
API accounts generally have age rules and may charge, so check the provider's terms (ask a parent or carer if you are under 18) and set a spending limit.
Never put a key into the repository. All sites under the same `YOURNAME.github.io` address share browser storage, so only host pages you trust there.

## Question pack format
```json
[{"topic":"Cell biology","type":"define","apply":false,"concept":"diffusion","prompt":"Define diffusion.","marks":2,
  "points":["Spreading of particles :: spread*|net movement & particles","Higher to lower concentration :: /high(er)? .*low(er)? concentration/"],
  "hint":"Think about direction."}]
```
`type`: recall, define, exam or essay. In keywords: `|` synonyms, `&` also required (same sentence), `||` a completely different wording, `*` any ending, `/.../` pattern, `=5` final answer.

## Code map (for adding features)
| File | Job |
|---|---|
| `app.js` | boot, tabs, event handling |
| `js/store.js` | IndexedDB, settings, folder tree |
| `js/subjects.js` | subjects, specs, default frameworks |
| `js/questions.js`, `js/bank.js` | question bank |
| `js/marking.js`, `js/mastery.js` | marking and the 5 mastery criteria |
| `js/srs.js`, `js/scheduler.js`, `js/notes.js` | SM-2, limits, card types |
| `js/anki*.js`, `js/libs.js`, `js/backup.js` | import and backup |
| `js/ai.js` | AI prompt and API calls |
| `js/views/` | one file per screen |

**After changing any file, change `VERSION` in `sw.js`** (and add new files to its `FILES` list).

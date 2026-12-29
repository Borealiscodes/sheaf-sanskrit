# 🏗️ Pāṇini Sheaf (`पाणिनि-शीफ़्` / `sheaf-sanskrit`)

> **Status: 🚧 Under Construction (`v0.1.0-alpha` — Paused for Sleep 😴)**  
> **Maintainer:** Borealis Serenity Hedling ([`@Borealiscodes`](https://github.com) • ORCID: `0009-0004-7968-5707`)  
> **Companion Directory:** [`Borealiscodes/awesome-sanskrit-fork`](https://github.com)  
> **Known Issue (`v0.1.0-alpha`):** While the core cellular sheaf engine (`src/sheaf.js`) and all `8/8` Node.js CI tests pass, the live GitHub Pages HTML/SVG frontend currently stalls on `"Loading level..."` (`src/app.js` initialization/DOM wiring bug). Fixing the browser mount is queued for the next session after some sleep!

**An interactive, screen-reader-accessible HTML5 & JavaScript puzzle game that teaches foundational Sanskrit (`संस्कृतम्`) through cellular sheaf theory.**

---

## Repository Layout

```text
sheaf-sanskrit/
├── .github/
│   └── workflows/
│       └── ci.yml           # Runs `node --test`, WCAG/Devanagari checks & GitHub Pages deploy
├── index.html               # Accessible semantic UI + interactive SVG sheaf canvas
├── styles.css               # High-contrast, reduced-motion-safe complex-script styling
├── src/
│   ├── sheaf.js             # Pure cellular sheaf engine (0-cells, 1-cells, restriction maps, coboundary)
│   ├── levels.js            # Progressive Sanskrit levels (Kāraka, Sandhi, Samānādhikaraṇa)
│   └── app.js               # Interactive SVG renderer, keyboard navigation & ARIA live announcements [⚠ WIP Fix]
├── tests/
│   └── sheaf.test.mjs       # Zero-dependency Node (`node:test`) unit & H⁰ solvability suite (8/8 passing)
└── README.md                # Accessible overview, mathematical-linguistic bridge & roadmap
```

---

## Why Cellular Sheaves + Sanskrit? (An Accessible Guide)

If you have never studied algebraic topology *or* Sanskrit, do not worry—you do not need any math or linguistics prerequisites to play. Both fields share a surprisingly intuitive core idea: **local rules determine global meaning**.

### 1. How Sanskrit Works: Local Glue Instead of Rigid Word Order
In English, word order does the heavy lifting: *"The hero sees the moon"* means something completely different from *"The moon sees the hero."*

Sanskrit works differently:
* **Case Endings (*Vibhakti* — `विभक्तिः`):** Nouns wear grammatical endings that announce their role in the sentence—who is acting (*Kartṛ* / Nominative), what is being acted upon (*Karman* / Accusative), or what tool is used (*Karaṇa* / Instrumental). Because every word carries its own role tag, Sanskrit words can move around freely without breaking meaning.
* **Sound Merging (*Sandhi* — `सन्धिः`):** When two Sanskrit words touch, their boundary sounds blend smoothly to make pronunciation effortless (for example, *tathā* + *iti* merges into *tatheti*).

### 2. How a Cellular Sheaf Models That
A **cellular sheaf** is simply a network (a graph of dots and connecting lines) where every piece of data must agree with its neighbors:

| Sheaf Concept | Plain-Language Meaning | Sanskrit Role in the Game |
| :--- | :--- | :--- |
| **Vertex (`0-cell`)** | A slot or node in the puzzle | A word position (e.g., **Agent**, **Object**, **Action**) |
| **Stalk (`ℱ(v)`)** | The menu of choices at a node | Candidate inflected forms (*vīraḥ*, *vīram*, *vīrāḥ*) |
| **Edge (`1-cell`)** | A rule connecting two nodes | Grammatical agreement (*Kāraka*) or sound-merging (*Sandhi*) |
| **Coboundary Tension (`δ⁰ s ≠ 0`)** | A mismatch along a connecting line | A red/dashed edge explaining *why* two forms clash (e.g., singular noun + plural verb) |
| **Global Section (`H⁰`)** | Every single line agrees at once | A valid, grammatically harmonious Sanskrit sentence |

---

## Nuances & Intentional Simplifications

To keep the puzzles approachable for beginners while respecting both disciplines, this game makes a few deliberate design choices:

1. **Pedagogical Granularity over Exhaustive Pāṇinian Rules:** Pāṇini's *Aṣṭādhyāyī* (`अष्टाध्यायी`) contains ~4,000 generative *sūtras* covering subtle Vedic and classical edge cases. Early levels model core classical patterns (such as *Guṇa* vowel *sandhi* and primary *kāraka* roles) cleanly before introducing exceptions.
2. **Script & Transliteration Side-by-Side:** Every morpheme is presented in both native **Devanagari (`देवनागरी`)** and **IAST** Latin transliteration (`sa` and `sa-Latn` language tags), alongside plain-English grammatical glosses—so learners never hit a wall if they are still learning Devanagari conjuncts.
3. **Zero-Dependency, Offline-First Architecture:** Built with pure HTML5, CSS, and standard ES Modules (`src/`), with zero external frameworks or CDNs. It runs offline via `file://`, a local static server, or constrained ARM64/Termux environments.
4. **Tested Mathematical Solvability (`node --test`):** Every puzzle level is verified in Continuous Integration (`.github/workflows/ci.yml`) to guarantee that at least one valid global section (`H⁰`) exists and that invalid combinations trigger clear, human-readable explanations.

---

## Accessibility Design (`WCAG 2.2 AA/AAA`)

Visual graph puzzles often exclude keyboard and screen-reader users. `sheaf-sanskrit` treats non-visual navigation as a first-class requirement:
* **Full Keyboard Parity:** Every graph vertex (`0-cell`) and stalk option is reachable via `Tab` / arrow keys without a mouse.
* **ARIA Live Announcements:** Selecting a morpheme immediately announces edge compatibility (`[PASS]` or `[TENSION]`) and pedagogical hints via `aria-live="polite"`.
* **Non-Color-Only Status Cues:** Edges use distinct stroke patterns (dashed vs. solid), icons, and text labels alongside color contrast.
* **Reduced Motion & Complex-Script Typography:** Respects `prefers-reduced-motion` and pairs system Devanagari fonts (`Noto Sans Devanagari`) with generous line height so Vedic and classical diacritics never clip.

---

## Roadmap (`v0.1` → `v0.3`)

- [x] **Core Prototype:** Python CLI proof-of-concept for *Kāraka* triangles and *Guṇa Sandhi* edges
- [x] **`v0.1.0-alpha` Engine & CI:** Pure JS sheaf engine (`src/sheaf.js`), Node test suite (`tests/sheaf.test.mjs`, `8/8` passing), and GitHub Pages CI pipeline
- [ ] **`v0.1.1` Frontend Canvas Fix (Next Up):** Debug why `src/app.js` stalls on `"Loading level..."` on GitHub Pages so the SVG graph and stalk buttons mount cleanly
- [ ] **`v0.2.0` Tripartite Morphology & Cases:** All 8 *Vibhakti* cases, *napuṃsakaliṅga* (neuter) & *dvivacana* (dual) invariants, consonant *Visarga Sandhi*, and *Dhātu* verb-root transformations
- [ ] **`v0.3.0` 2-Cell Simplices & Audio:** Triangular `2-cells` for *Samāsa* compounds (`H¹` cycles) and Web Speech / phonetic pronunciation playback

---

## Running Locally & Running Tests

No `npm install` or build step is required.

```bash
# 1. Run the zero-dependency Node.js unit & level-solvability test suite
node --test tests/sheaf.test.mjs

# 2. Serve locally with Python (ES modules require an HTTP server rather than file://)
python3 -m http.server 8080
```

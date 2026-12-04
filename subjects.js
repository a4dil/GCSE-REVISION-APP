// Subject metadata: specification, assessment structure, marking rules and starter folders.
export const SUBJECTS = [
  { id: 'maths', name: 'Maths', board: 'Edexcel', code: '1MA1', icon: '➗',
    papers: 'Paper 1 (non-calculator), Papers 2 and 3 (calculator). Each 1h 30m, 80 marks.',
    rules: ['M marks = correct method, A marks = accurate answer, B marks = independent.', 'Show working; give units; round only at the end and to the accuracy asked.', '"Show that" and "prove" need every step.'],
    folders: [['Number', ['Fractions, decimals and percentages', 'Indices, surds and standard form']], ['Algebra', ['Equations and inequalities', 'Graphs and sequences']], ['Ratio and proportion', []], ['Geometry and measures', ['Pythagoras and trigonometry', 'Circle theorems and vectors']], ['Probability', []], ['Statistics', []]] },
  { id: 'englit', name: 'English Literature', board: 'AQA', code: '8702', icon: '📚',
    papers: 'Paper 1: Shakespeare and the 19th-century novel (1h 45m, 64 marks, 40%). Paper 2: Modern texts and poetry (2h 15m, 96 marks, 60%). Closed book.',
    rules: ['AO1: informed personal response with textual references and quotations.', 'AO2: analyse language, form and structure using subject terminology.', 'AO3: relate the text to its context.', 'AO4: spelling, punctuation and grammar (Shakespeare and modern text).', '30-mark essays: AO1 12, AO2 12, AO3 6. Level of response marking.'],
    folders: [['Paper 1', ['Macbeth', 'A Christmas Carol']], ['Paper 2', ['An Inspector Calls', 'Power and Conflict poetry', 'Unseen poetry']]] },
  { id: 'englang', name: 'English Language', board: 'AQA', code: '8700', icon: '✍️',
    papers: 'Paper 1: Explorations in creative reading and writing. Q1 4, Q2 8, Q3 8, Q4 20, Q5 40. Paper 2: Writers’ viewpoints and perspectives. Q1 4, Q2 8, Q3 12, Q4 16, Q5 40. Each 1h 45m, 80 marks, 50%.',
    rules: ['Reading: AO1 identify and synthesise, AO2 language and structure, AO3 compare viewpoints, AO4 evaluate critically.', 'Writing: AO5 content and organisation (24), AO6 technical accuracy (16).', 'Use judicious quotations and accurate terminology; explain effects, never just feature-spot.'],
    folders: [['Paper 1', ['Q1 to Q4 Reading', 'Q5 Creative writing']], ['Paper 2', ['Q1 to Q4 Reading', 'Q5 Viewpoint writing']], ['Terminology', []]] },
  { id: 'biology', name: 'Biology', board: 'AQA', code: '8461 Higher (Triple)', icon: '🧬',
    papers: 'Paper 1: topics 1 to 4. Paper 2: topics 5 to 7. Each 1h 45m, 100 marks, 50%.',
    rules: ['Use exact specification terminology.', 'Describe = what happens; explain = say why, using "because".', '6-mark answers are level marked and need a logical sequence.', 'Required practicals: name variables, controls and how to improve repeatability.'],
    folders: [['Paper 1', ['Cell biology', 'Organisation', 'Infection and response', 'Bioenergetics']], ['Paper 2', ['Homeostasis and response', 'Inheritance, variation and evolution', 'Ecology']], ['Required practicals', []]] },
  { id: 'chemistry', name: 'Chemistry', board: 'AQA', code: '8462 Higher (Triple)', icon: '⚗️',
    papers: 'Paper 1: topics 1 to 5. Paper 2: topics 6 to 10. Each 1h 45m, 100 marks, 50%.',
    rules: ['Name particles precisely (atom, ion, molecule, electron).', 'Bonding answers must say what is attracted to what, or which forces are overcome.', 'Show working and units in calculations.'],
    folders: [['Paper 1', ['Atomic structure and the periodic table', 'Bonding, structure and properties', 'Quantitative chemistry', 'Chemical changes', 'Energy changes']], ['Paper 2', ['Rate and extent of chemical change', 'Organic chemistry', 'Chemical analysis', 'Chemistry of the atmosphere', 'Using resources']], ['Required practicals', []]] },
  { id: 'physics', name: 'Physics', board: 'AQA', code: '8463 Higher (Triple)', icon: '🧲',
    papers: 'Paper 1: topics 1 to 4. Paper 2: topics 5 to 8. Each 1h 45m, 100 marks, 50%.',
    rules: ['Calculations: equation, substitution, rearrangement, answer, unit.', 'Use correct SI units and convert prefixes first.', 'Describe energy transfers using named stores and pathways.'],
    folders: [['Paper 1', ['Energy', 'Electricity', 'Particle model of matter', 'Atomic structure']], ['Paper 2', ['Forces', 'Waves', 'Magnetism and electromagnetism', 'Space physics']], ['Required practicals', []]] },
  { id: 'french', name: 'French', board: 'Edexcel', code: '1FR1', icon: '🇫🇷',
    papers: 'Four papers, 50 marks and 25% each: Speaking, Listening, Reading, Writing (Higher writing 1h 20m: informal open response, formal open response, translation into French).',
    rules: ['Accents, agreements and verb endings count.', 'Writing: develop and justify ideas; use a range of tenses, accurately.', 'Translation: convey every element of the meaning.'],
    folders: [['Theme 1 My personal world', []], ['Theme 2 Lifestyle and wellbeing', []], ['Theme 3 My neighbourhood', []], ['Theme 4 Media and technology', []], ['Theme 5 Studying and my future', []], ['Theme 6 Travel and tourism', []], ['Grammar', []]] },
  { id: 'geography', name: 'Geography', board: 'AQA', code: '8035', icon: '🌍',
    papers: 'Paper 1: Living with the physical environment (1h 30m, 88 marks, 35%). Paper 2: Challenges in the human environment (1h 30m, 88 marks, 35%). Paper 3: Geographical applications (76 marks, 30%).',
    rules: ['Develop points with chains of reasoning: this means that, which leads to.', 'Use named examples and case-study facts where asked.', 'Quote data with units from figures.', '9-mark questions need a justified judgement.'],
    folders: [['Paper 1', ['The challenge of natural hazards', 'The living world', 'Physical landscapes in the UK']], ['Paper 2', ['Urban issues and challenges', 'The changing economic world', 'The challenge of resource management']], ['Paper 3', ['Issue evaluation', 'Fieldwork']]] },
  { id: 'compsci', name: 'Computer Science', board: 'OCR', code: 'J277', icon: '💻',
    papers: 'J277/01 Computer systems and J277/02 Computational thinking, algorithms and programming. Each 1h 30m, 80 marks, 50%.',
    rules: ['Use technical terms; brand names and vague words such as "faster" alone earn nothing.', 'Apply answers to the scenario.', '8-mark questions are level marked and need a justified conclusion.', 'Code in OCR Exam Reference Language or a high-level language.'],
    folders: [['Paper 1 Computer systems', ['Systems architecture', 'Memory and storage', 'Networks and protocols', 'Network security', 'Systems software', 'Ethical, legal, cultural and environmental impacts']], ['Paper 2 Algorithms and programming', ['Algorithms', 'Programming fundamentals', 'Producing robust programs', 'Boolean logic', 'Languages and IDEs']]] }
];
export const subjectById = id => SUBJECTS.find(s => s.id === id);

// Cue patterns let the offline marker look for evidence of a step. They detect presence, not quality.
const peta = [
  ['P', 'Point', 'Make a clear argument answering the question.', 'presents?|portrays?|shows?|suggests? that|conveys?|argues?|depicts?'],
  ['E', 'Evidence', 'Introduce a relevant quotation.', '["“‘][^"”’]{3,}["”’]|(^|\\s)\'[^\']{3,}\''],
  ['T', 'Technique', 'Identify the writer’s method.', 'metaphor|simile|personification|imagery|adjective|verb|noun|adverb|imperative|repetition|alliteration|sibilance|dramatic irony|stage direction|juxtaposition|symbol|motif|foreshadow|semantic field|caesura|enjambment|rhetorical|soliloquy|monologue|pronoun|listing|triplet|oxymoron|hyperbole|pathetic fallacy|structur'],
  ['A', 'Analysis', 'Analyse individual words and their implications.', 'the (word|verb|adjective|noun|adverb|phrase|pronoun)|connot|impl(y|ies)|associat'],
  ['E', 'Evaluation', 'Evaluate the significance of the quotation.', 'significan|crucial|powerful|effective|importan|pivotal|ultimately|most strikingly'],
  ['A', 'Alternative interpretation', 'Explore another possible meaning.', 'alternativ|on the other hand|conversely|(could|might|may) also|another (reading|interpretation)|perhaps'],
  ['C', 'Context', 'Connect to relevant historical or social context.', '1[0-9]{3}|victorian|edwardian|jacobean|elizabethan|contemporary (audience|reader)|society|class|patriarch|war|king james|capitalis|socialis|poverty|religio|century|historical'],
  ['C', 'Creator’s intention', 'Explain what the writer wants the audience to understand.', '(priestley|shakespeare|dickens|stevenson|the (writer|poet|playwright|author))[^.]{0,80}(wants?|intends?|aims?|criticis|challeng|warns?|urges?|uses? .{0,60} to|suggests|forces?|encourages?)|intention'],
  ['R', 'Reader/audience response', 'Explain how the audience might react.', '(audience|reader)s?[^.]{0,80}(feel|react|realis|question|sympath|shock|understand|forced|encouraged|left|may|might|would|is made)']
];
const bulb = [
  ['L', 'Language', 'Analyse individual words.'], ['I', 'Imagery', 'Explore images and associations.'], ['G', 'Genre', 'Consider dramatic conventions.'],
  ['H', 'Historical context', 'Connect to the period.'], ['T', 'Tone', 'Explore the speaker’s attitude.'], ['B', 'Beginning/end', 'Consider structural positioning.'],
  ['U', 'Underlying meaning', 'Explore deeper implications.'], ['L', 'Links', 'Connect to other characters, themes or moments.'], ['B', 'Bigger picture', 'Connect to the writer’s overall message.']
];
const mk = (prefix, rows) => rows.map(([k, label, desc, cue], i) => ({ id: `${prefix}${i}`, k, label, desc, cue: cue || '' }));
export function DEFAULT_FRAMEWORKS() {
  const make = () => [
    { id: 'peta', name: 'PETA EACCR', purpose: 'Paragraph-building structure', enabled: true, required: true, items: mk('peta', peta) },
    { id: 'bulb', name: 'LIGHTBULB', purpose: 'Analysis-quality checklist to prevent shallow or repetitive analysis', enabled: true, required: true, items: mk('bulb', bulb) }
  ];
  return { englit: make(), englang: make() };
}

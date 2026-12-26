-- Align 22 Aptitude Preparation Roadmap topics into exact Module 1/2/3 sequence
-- while preserving existing roadmap_items UUIDs, bookmarks, progress rows, and FKs.

BEGIN;

-- 1. Enrich canonical_skills aliases so Company Applications skill mapping recognizes all 22 topics
UPDATE public.canonical_skills
SET aliases = ARRAY[
  'quantitative aptitude', 'quant', 'numerical ability', 'number system',
  'simplification', 'hcf', 'lcm', 'hcf and lcm', 'percentages',
  'ratio and proportion', 'average', 'profit and loss',
  'simple and compound interest', 'time and work', 'time speed and distance'
]
WHERE slug = 'quantitative-aptitude';

UPDATE public.canonical_skills
SET aliases = ARRAY[
  'logical reasoning', 'number series', 'alphabet series', 'letter series',
  'coding decoding', 'coding and decoding', 'blood relations',
  'direction sense', 'seating arrangement', 'syllogisms'
]
WHERE slug = 'logical-reasoning';

UPDATE public.canonical_skills
SET aliases = ARRAY[
  'verbal ability', 'reading comprehension', 'synonyms', 'antonyms',
  'synonyms and antonyms', 'sentence correction', 'error spotting', 'para jumbles'
]
WHERE slug = 'verbal-ability';

-- 2. Shift aptitude roadmap sort_order temporarily to avoid any unique ordering collision
UPDATE public.roadmap_items
SET sort_order = sort_order + 1000
WHERE domain = 'aptitude'
  AND roadmap_id = 'a0000000-0000-4000-8000-000000000001';

-- 3. Update the 22 aptitude topics to exact canonical titles, slugs, difficulty, duration, and order
UPDATE public.roadmap_items
SET
  slug = v.slug,
  category = v.category,
  title = v.title,
  description = v.description,
  learning_objectives = v.learning_objectives::jsonb,
  learning_content = v.learning_content,
  difficulty = v.difficulty,
  estimated_minutes = v.estimated_minutes,
  sort_order = v.sort_order,
  updated_at = now()
FROM (
  VALUES
    -- Module 1: Quantitative Aptitude (1-10)
    (
      'a1000000-0000-4000-8000-000000000001'::uuid,
      'number-system',
      'Quantitative Aptitude',
      'Number System',
      'Master divisibility rules, factors, remainders, unit digits, and classification of numbers frequently tested in placement OAs.',
      '["Classify natural numbers, integers, primes, and co-primes","Apply divisibility rules for 2 through 11 without long division","Compute unit digits using power cyclicity and modular remainders"]'::text,
      'Key Concepts:
- Divisibility: Divisible by 3 or 9 if sum of digits is divisible by 3 or 9; by 11 if the alternating digit sum is divisible by 11.
- Unit Digit Cyclicity: Last digits of powers of 2, 3, 7, 8 repeat in cycles of 4; powers of 4, 9 repeat in cycles of 2.
- Remainder Theorem: (a × b) mod n = ((a mod n) × (b mod n)) mod n.',
      'easy',
      35,
      1
    ),
    (
      'a1000000-0000-4000-8000-000000000002'::uuid,
      'simplification',
      'Quantitative Aptitude',
      'Simplification',
      'Build calculation speed with BODMAS order of operations, fractions, surds, indices, and algebraic identities.',
      '["Evaluate complex BODMAS expressions without sign mistakes","Simplify nested fractions, surds, and exponents rapidly","Use algebraic identities to reduce large numeric products"]'::text,
      'Key Concepts:
- BODMAS Priority: Brackets, Orders (powers/roots), Division/Multiplication (left to right), Addition/Subtraction (left to right).
- Identities: a^2 - b^2 = (a-b)(a+b); (a+b)^2 - (a-b)^2 = 4ab.
- Indices: a^m × a^n = a^(m+n), (a^m)^n = a^(mn), a^(-n) = 1/a^n.',
      'easy',
      30,
      2
    ),
    (
      'a1000000-0000-4000-8000-000000000009'::uuid,
      'hcf-and-lcm',
      'Quantitative Aptitude',
      'HCF and LCM',
      'Compute greatest common divisors and least common multiples for integers, fractions, remainder patterns, and cyclic bells/tracks.',
      '["Find HCF and LCM using prime factorization and Euclid division","Compute HCF and LCM of fractions cleanly","Solve greatest-divisor and least-dividend remainder problems"]'::text,
      'Key Concepts:
- Product Identity: For two positive integers a and b, HCF(a, b) × LCM(a, b) = a × b.
- Fractions: HCF = HCF(numerators) / LCM(denominators); LCM = LCM(numerators) / HCF(denominators).
- Remainder Shortcut: Smallest number leaving remainder r when divided by a, b, c is LCM(a, b, c) + r.',
      'easy',
      30,
      3
    ),
    (
      'a1000000-0000-4000-8000-000000000003'::uuid,
      'percentages',
      'Quantitative Aptitude',
      'Percentages',
      'Convert rapidly between percentages and fractions and solve successive change, base-shift, and comparison problems.',
      '["Memorize essential fraction-to-percentage equivalents","Apply net successive percentage change formula","Avoid base-shift errors in percentage comparison questions"]'::text,
      'Key Concepts:
- Fraction Equivalents: 1/2=50%, 1/3=33.33%, 1/4=25%, 1/5=20%, 1/6=16.67%, 1/8=12.5%, 1/9=11.11%.
- Successive Change: Net % change for +a% followed by +b% is a + b + (ab/100).
- Base Shift: If A is x% more than B, B is (x / (100 + x)) × 100% less than A.',
      'easy',
      35,
      4
    ),
    (
      'a1000000-0000-4000-8000-000000000004'::uuid,
      'ratio-and-proportion',
      'Quantitative Aptitude',
      'Ratio and Proportion',
      'Combine multi-term ratios, distribute partnership shares, and apply mean proportion and variation rules.',
      '["Merge two ratios A:B and B:C into A:B:C seamlessly","Solve mean, third, and fourth proportional questions","Allocate partnership profits by capital × time period"]'::text,
      'Key Concepts:
- Combining Ratios: Scale the shared term to LCM of its values in both ratios.
- Proportion: If a:b :: c:d, ad = bc. Mean proportional between a and b is sqrt(ab).
- Partnership: Profit ratio = (Investment_1 × Time_1) : (Investment_2 × Time_2).',
      'easy',
      35,
      5
    ),
    (
      'a1000000-0000-4000-8000-000000000005'::uuid,
      'average',
      'Quantitative Aptitude',
      'Average',
      'Calculate weighted averages, replacement value shifts, and age-group problems using deviation shortcuts.',
      '["Apply assumed-mean deviation to compute averages quickly","Solve group replacement, inclusion, and exclusion problems","Compute combined weighted averages across multiple cohorts"]'::text,
      'Key Concepts:
- Definition: Average = Sum of observations / Count.
- Replacement Shortcut: New Value = Replaced Value + (Change in Average × Total Count).
- Weighted Average: (n1×A1 + n2×A2) / (n1 + n2).',
      'easy',
      30,
      6
    ),
    (
      'a1000000-0000-4000-8000-000000000006'::uuid,
      'profit-and-loss',
      'Quantitative Aptitude',
      'Profit and Loss',
      'Master Cost Price, Selling Price, Marked Price, successive discounts, and dishonest seller problems.',
      '["Compute profit/loss percentage strictly on Cost Price","Link Marked Price, Discount %, and Selling Price cleanly","Solve equal-selling-price gain/loss traps immediately"]'::text,
      'Key Concepts:
- Profit % = ((SP - CP) / CP) × 100; SP = CP × (1 + Profit%/100).
- Discount % acts on Marked Price (MP): SP = MP × (1 - Discount%/100).
- Equal SP Rule: Selling two items at the same SP, one at x% gain and one at x% loss, always gives a net loss of (x/10)^2 %.',
      'medium',
      40,
      7
    ),
    (
      'a1000000-0000-4000-8000-000000000007'::uuid,
      'simple-and-compound-interest',
      'Quantitative Aptitude',
      'Simple and Compound Interest',
      'Contrast linear simple interest with compounding growth, half-yearly compounding, and 2-year/3-year CI-SI differences.',
      '["Compute Simple Interest and Principal/Rate/Time inverses","Evaluate annual, half-yearly, and quarterly compounding","Apply the 2-year and 3-year CI - SI difference formulas"]'::text,
      'Key Concepts:
- Simple Interest: SI = (P × R × T) / 100.
- Compound Interest: A = P(1 + R/100)^T; CI = A - P.
- 2-Year Difference: CI - SI = P × (R/100)^2.',
      'medium',
      40,
      8
    ),
    (
      'a1000000-0000-4000-8000-000000000008'::uuid,
      'time-and-work',
      'Quantitative Aptitude',
      'Time and Work',
      'Use the LCM total-work unit method to solve combined effort, efficiency ratios, man-days, and leaving/joining problems.',
      '["Represent total work as the LCM of individual durations","Solve efficiency-ratio and alternate-day work problems","Apply the M1 × D1 × H1 / W1 chain rule"]'::text,
      'Key Concepts:
- LCM Unit Method: Total Work = LCM(times); Daily Efficiency = Total Work / Time.
- Two Workers: Combined time = (x × y) / (x + y).
- Chain Rule: (M1 × D1 × H1) / W1 = (M2 × D2 × H2) / W2.',
      'medium',
      45,
      9
    ),
    (
      'a1000000-0000-4000-8000-000000000010'::uuid,
      'time-speed-and-distance',
      'Quantitative Aptitude',
      'Time, Speed and Distance',
      'Solve relative speed, trains crossing platforms/bridges, boats and streams, and harmonic average speed questions.',
      '["Convert between km/h and m/s effortlessly","Compute relative speed in same and opposite directions","Solve train-length and upstream/downstream boat problems"]'::text,
      'Key Concepts:
- Conversion: 1 km/h = 5/18 m/s; 1 m/s = 18/5 km/h.
- Equal Distance Avg Speed: (2 × u × v) / (u + v).
- Relative Speed: Opposite = u + v; Same direction = |u - v|.
- Boats: Downstream = b + s; Upstream = b - s.',
      'medium',
      45,
      10
    ),
    -- Module 2: Logical Reasoning (11-17)
    (
      'a1000000-0000-4000-8000-000000000011'::uuid,
      'number-series',
      'Logical Reasoning',
      'Number Series',
      'Recognize multi-level difference progressions, geometric ratios, alternating terms, square/cube offsets, and wrong numbers.',
      '["Test first and second differences methodically","Detect ×k ± c multiplication and square/cube progressions","Identify alternating odd/even index sequences"]'::text,
      'Key Concepts:
- Difference Ladder: Take consecutive term differences, then second differences if needed.
- Steep Growth: Check ×n ± k or squares/cubes (n^2 ± c, n^3 ± c).
- Alternating Patterns: Split odd and even positions into two separate sub-series.',
      'easy',
      30,
      11
    ),
    (
      'a1000000-0000-4000-8000-000000000017'::uuid,
      'alphabet-series',
      'Logical Reasoning',
      'Alphabet Series',
      'Solve single-letter, multi-letter cluster, cyclic wrap-around, and continuous-pattern blank-fill alphabet series.',
      '["Map letters instantly using EJOTY (5, 10, 15, 20, 25) positions","Handle cyclic wrap-around across Z back to A cleanly","Break continuous repeated-letter blocks into repeating groups"]'::text,
      'Key Concepts:
- EJOTY Anchor: E=5, J=10, O=15, T=20, Y=25 (plus A=1, Z=26).
- Multi-letter Terms: Track position 1 across terms independently, then position 2, then position 3.
- Continuous Series: Count total characters (including blanks) and factor into equal-length repeating periods (e.g. 12 = 3×4 or 4×3).',
      'easy',
      25,
      12
    ),
    (
      'a1000000-0000-4000-8000-000000000012'::uuid,
      'coding-and-decoding',
      'Logical Reasoning',
      'Coding and Decoding',
      'Crack letter-shift ciphers, opposite-pair mappings, symbol codes, and common-word sentence substitution puzzles.',
      '["Detect forward/backward shifts, reversals, and opposite pairs (sum = 27)","Solve letter-to-number positional sums and digit reductions","Decode fictitious sentence-word mappings by elimination"]'::text,
      'Key Concepts:
- Opposite Letter Rule: Opposite pairs add to 27 (A↔Z=1+26, B↔Y=2+25, M↔N=13+14).
- Structural Patterns: Direct position shift, cross/diagonal reversal, or vowel-vs-consonant offsets.',
      'easy',
      30,
      13
    ),
    (
      'a1000000-0000-4000-8000-000000000013'::uuid,
      'blood-relations',
      'Logical Reasoning',
      'Blood Relations',
      'Construct generational family trees to resolve pointing-to-a-person clues and coded relational symbols without ambiguity.',
      '["Sketch crisp generation trees with gender and spouse notations","Work backwards from self/my in pointing-out questions","Evaluate coded operator chains accurately"]'::text,
      'Key Concepts:
- Tree Symbols: Vertical line = parent-child, double line = marriage, single horizontal = siblings, (+)/(-) for gender.
- Rule: Never infer gender from a person''s first name unless explicitly supported by family clues.',
      'easy',
      30,
      14
    ),
    (
      'a1000000-0000-4000-8000-000000000014'::uuid,
      'direction-sense',
      'Logical Reasoning',
      'Direction Sense',
      'Track 90° and 45° turns across cardinal axes, compute shortest Euclidean distance, and answer shadow-direction questions.',
      '["Accumulate net North-South and East-West movement","Compute straight-line distance with Pythagoras triples (3-4-5, 5-12-13, 6-8-10)","Deduce facing direction from morning and evening shadow clues"]'::text,
      'Key Concepts:
- Coordinate Sum: Track Δx (East+, West-) and Δy (North+, South-); Distance = sqrt(Δx^2 + Δy^2).
- Shadows: Morning (sun in East) → shadows point West. Evening (sun in West) → shadows point East.',
      'easy',
      25,
      15
    ),
    (
      'a1000000-0000-4000-8000-000000000015'::uuid,
      'seating-arrangement',
      'Logical Reasoning',
      'Seating Arrangement',
      'Solve single-row, parallel-row, and circular (center-facing and outward-facing) seating puzzles systematically.',
      '["Prioritize fixed-anchor clues before branching possibilities","Apply inward vs outward left/right rules around circles","Audit every constraint before selecting final answers"]'::text,
      'Key Concepts:
- Circular Center-Facing: Right = Counter-clockwise, Left = Clockwise.
- Circular Outward-Facing: Right = Clockwise, Left = Counter-clockwise.
- Always list indirect/negative clues cleanly so you prune impossible cases quickly.',
      'medium',
      45,
      16
    ),
    (
      'a1000000-0000-4000-8000-000000000016'::uuid,
      'syllogisms',
      'Logical Reasoning',
      'Syllogisms',
      'Evaluate All, Some, No, and Some Not conclusions using minimal Venn diagrams, possibility rules, and Either-Or conditions.',
      '["Draw basic and complementary Venn diagrams for premises","Distinguish definite truths from valid possibilities","Identify valid Either-Or complementary pairs"]'::text,
      'Key Concepts:
- Definite Truth: A conclusion follows definitely only if it holds across every valid Venn diagram of the statements.
- Either-Or Pair: Both conclusions individually fail, share subject & predicate, and pair (Some + No) or (All + Some Not).',
      'medium',
      40,
      17
    ),
    -- Module 3: Verbal Ability (18-22)
    (
      'a1000000-0000-4000-8000-000000000018'::uuid,
      'reading-comprehension',
      'Verbal Ability',
      'Reading Comprehension',
      'Extract main ideas, logical inferences, assumption checks, and author tone from analytical placement passages.',
      '["Summarize each paragraph''s core purpose as you read","Distinguish explicit facts from valid inferences","Eliminate extreme, out-of-scope, and distorted choices"]'::text,
      'Key Concepts:
- Active Passage Mapping: Note topic + claim + shift words ("however", "yet", "consequently") per paragraph.
- Inference Guardrail: A valid inference must stay strictly grounded in passage evidence without outside assumptions.',
      'medium',
      40,
      18
    ),
    (
      'a1000000-0000-4000-8000-000000000019'::uuid,
      'synonyms-and-antonyms',
      'Verbal Ability',
      'Synonyms and Antonyms',
      'Decode high-frequency placement vocabulary using Greek/Latin roots, prefixes, tone polarity, and sentence context.',
      '["Break unfamiliar words into common roots, prefixes, and suffixes","Match word connotation and part-of-speech strictly","Use elimination via positive/neutral/negative polarity"]'::text,
      'Key Concepts:
- High-Yield Roots: "bene" (good), "mal" (bad), "ambi" (both), "loqu" (speak), "chron" (time), "ephemer" (short-lived).
- Part-of-Speech Rule: A synonym or antonym must match the grammatical role (noun/verb/adjective) of the target word.',
      'easy',
      30,
      19
    ),
    (
      'a1000000-0000-4000-8000-000000000021'::uuid,
      'sentence-correction',
      'Verbal Ability',
      'Sentence Correction',
      'Identify parallelism breaks, misplaced modifiers, faulty comparisons, wordiness, and tense mismatches in corporate English.',
      '["Enforce strict grammatical parallelism in lists and pairs","Fix misplaced/dangling modifiers and apples-to-oranges comparisons","Select concise, unambiguous idiomatic phrasing"]'::text,
      'Key Concepts:
- Parallelism: Coordinated items joined by "and", "or", "not only...but also" must keep identical grammatical structure.
- Comparison Symmetry: Compare equivalent nouns ("The latency of Service A is lower than that of Service B").',
      'medium',
      30,
      20
    ),
    (
      'a1000000-0000-4000-8000-000000000020'::uuid,
      'error-spotting',
      'Verbal Ability',
      'Error Spotting',
      'Pinpoint grammar violations across subject-verb agreement, prepositions, pronouns, conditionals, and article usage in segmented sentences.',
      '["Verify subject-verb agreement across intervening phrases","Catch preposition, article, and pronoun-case errors quickly","Audit conditional clauses (Type 1, 2, and 3) accurately"]'::text,
      'Key Concepts:
- Subject-Verb Agreement: Ignore prepositional phrases ("The quality of the modules is...", "Neither the lead nor the engineers were...").
- Pronouns & Cases: Use objective case ("me", "him", "them") after prepositions like "between" ("between you and me").',
      'medium',
      35,
      21
    ),
    (
      'a1000000-0000-4000-8000-000000000022'::uuid,
      'para-jumbles',
      'Verbal Ability',
      'Para Jumbles',
      'Reconstruct coherent paragraphs by spotting opening sentences, pronoun-antecedent pairs, acronyms, and logical transitions.',
      '["Identify the independent introductory sentence first","Pair pronouns and short references with their full antecedents","Validate chronological and cause-effect progression"]'::text,
      'Key Concepts:
- Opener Clue: Rarely begins with "However", "Therefore", "This", or unintroduced pronouns ("He", "They", "It").
- Mandatory Pairs: Full name → surname/acronym ("PlacementPilot... It...") and problem → solution sequencing.',
      'medium',
      35,
      22
    )
) AS v(id, slug, category, title, description, learning_objectives, learning_content, difficulty, estimated_minutes, sort_order)
WHERE roadmap_items.id = v.id;

-- 4. Update the 4 linked aptitude questions and answer keys whose topics were aligned above
UPDATE public.questions
SET
  slug = v.slug,
  title = v.title,
  prompt = v.prompt,
  difficulty = v.difficulty,
  options = v.options::jsonb,
  updated_at = now()
FROM (
  VALUES
    (
      'a2000000-0000-4000-8000-000000000009'::uuid,
      'apt-hcf-lcm-bells',
      'LCM & Product Relationship',
      'The HCF and LCM of two numbers are 12 and 144 respectively. If one of the numbers is 36, find the other number.',
      'easy',
      '{"category": "Quantitative Aptitude", "topic": "HCF and LCM", "choices": [{"id": "a", "text": "42"}, {"id": "b", "text": "48"}, {"id": "c", "text": "54"}, {"id": "d", "text": "60"}]}'::text
    ),
    (
      'a2000000-0000-4000-8000-000000000017'::uuid,
      'apt-alphabet-series-cluster',
      'Alphabet Letter Cluster Pattern',
      'Find the next term in the alphabet series: BDF, CFI, DHL, EJO, ?',
      'easy',
      '{"category": "Logical Reasoning", "topic": "Alphabet Series", "choices": [{"id": "a", "text": "FKR"}, {"id": "b", "text": "FLR"}, {"id": "c", "text": "FLS"}, {"id": "d", "text": "GMR"}]}'::text
    ),
    (
      'a2000000-0000-4000-8000-000000000019'::uuid,
      'apt-synonyms-antonyms-context',
      'Contextual Synonym Match',
      'Select the word closest in meaning to "PRAGMATIC" in: "The team chose a pragmatic architecture over an overly theoretical design."',
      'easy',
      '{"category": "Verbal Ability", "topic": "Synonyms and Antonyms", "choices": [{"id": "a", "text": "Impractical"}, {"id": "b", "text": "Practical and realistic"}, {"id": "c", "text": "Rigid and inflexible"}, {"id": "d", "text": "Ambiguous"}]}'::text
    ),
    (
      'a2000000-0000-4000-8000-000000000020'::uuid,
      'apt-error-spotting-agreement',
      'Subject-Verb Agreement Error Spotting',
      'Identify the segment with a grammatical error: "Neither the project manager / (A) nor the senior engineers / (B) was informed about / (C) the deployment change. / (D)"',
      'medium',
      '{"category": "Verbal Ability", "topic": "Error Spotting", "choices": [{"id": "a", "text": "Part (A): Neither the project manager"}, {"id": "b", "text": "Part (B): nor the senior engineers"}, {"id": "c", "text": "Part (C): was informed about"}, {"id": "d", "text": "Part (D): the deployment change"}]}'::text
    )
) AS v(id, slug, title, prompt, difficulty, options)
WHERE questions.id = v.id;

UPDATE public.aptitude_answer_keys
SET
  correct_option_id = v.correct_option_id,
  explanation = v.explanation
FROM (
  VALUES
    ('a2000000-0000-4000-8000-000000000009'::uuid, 'b', 'Using HCF × LCM = Product of numbers: (12 × 144) / 36 = 144 / 3 = 48.'),
    ('a2000000-0000-4000-8000-000000000017'::uuid, 'b', 'First letters shift +1 (B, C, D, E → F); second letters shift +2 (D, F, H, J → L); third letters shift +3 (F, I, L, O → R) → FLR.'),
    ('a2000000-0000-4000-8000-000000000019'::uuid, 'b', 'Pragmatic means dealing with matters sensibly and realistically based on practical considerations.'),
    ('a2000000-0000-4000-8000-000000000020'::uuid, 'c', 'With "neither...nor", the verb agrees with the nearer subject ("senior engineers", plural), so "was informed" should be "were informed".')
) AS v(question_id, correct_option_id, explanation)
WHERE aptitude_answer_keys.question_id = v.question_id;

COMMIT;

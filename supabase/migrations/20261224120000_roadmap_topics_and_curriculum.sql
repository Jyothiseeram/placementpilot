-- Stage 1: Roadmap-Based Aptitude & Technical Preparation Curriculum + Topic-Question Linkage
-- Additive forward-only migration preserving all existing tables, RLS policies, triggers, and grants.

-- 1. Extend public.roadmap_items with structured topic metadata & canonical skill mapping
ALTER TABLE public.roadmap_items
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS learning_content TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS canonical_skill_id UUID REFERENCES public.canonical_skills (id) ON DELETE SET NULL;

ALTER TABLE public.roadmap_items
  ADD CONSTRAINT chk_roadmap_items_slug_format CHECK (
    slug IS NULL OR slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  ),
  ADD CONSTRAINT chk_roadmap_items_objectives_array CHECK (
    jsonb_typeof(learning_objectives) = 'array'
  );

CREATE UNIQUE INDEX uq_roadmap_items_roadmap_slug
  ON public.roadmap_items (roadmap_id, slug)
  WHERE slug IS NOT NULL;

CREATE INDEX idx_roadmap_items_canonical_skill
  ON public.roadmap_items (canonical_skill_id)
  WHERE canonical_skill_id IS NOT NULL;

CREATE INDEX idx_roadmap_items_category
  ON public.roadmap_items (roadmap_id, category, sort_order);

-- 2. Extend public.questions with optional roadmap_item_id & canonical_skill_id links
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS roadmap_item_id UUID REFERENCES public.roadmap_items (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS canonical_skill_id UUID REFERENCES public.canonical_skills (id) ON DELETE SET NULL;

CREATE INDEX idx_questions_roadmap_item
  ON public.questions (roadmap_item_id)
  WHERE roadmap_item_id IS NOT NULL;

CREATE INDEX idx_questions_canonical_skill
  ON public.questions (canonical_skill_id)
  WHERE canonical_skill_id IS NOT NULL;

-- 3. Add complementary canonical skills idempotently for structured topic mapping
INSERT INTO public.canonical_skills (slug, name, category, aliases, default_domain)
VALUES
  (
    'programming-fundamentals',
    'Programming Fundamentals',
    'programming_languages',
    ARRAY['programming fundamentals', 'variables', 'operators', 'control statements', 'functions', 'recursion', 'c programming'],
    'technical'
  ),
  (
    'sorting-searching',
    'Sorting and Searching',
    'dsa',
    ARRAY['sorting', 'searching', 'binary search', 'merge sort', 'quick sort'],
    'coding'
  ),
  (
    'quantitative-aptitude',
    'Quantitative Aptitude',
    'communication_soft_skills',
    ARRAY['quantitative aptitude', 'quant', 'numerical ability', 'number system', 'percentages', 'profit and loss', 'time and work'],
    'aptitude'
  ),
  (
    'logical-reasoning',
    'Logical Reasoning',
    'communication_soft_skills',
    ARRAY['logical reasoning', 'number series', 'coding decoding', 'syllogisms', 'puzzles', 'blood relations', 'direction sense'],
    'aptitude'
  ),
  (
    'verbal-ability',
    'Verbal Ability',
    'communication_soft_skills',
    ARRAY['verbal ability', 'reading comprehension', 'grammar', 'vocabulary', 'sentence correction', 'para jumbles'],
    'aptitude'
  ),
  (
    'graphql',
    'GraphQL',
    'backend',
    ARRAY['graphql'],
    'technical'
  )
ON CONFLICT (slug) DO NOTHING;

-- 4. Seed published Aptitude & Technical Preparation Roadmaps (idempotent)
INSERT INTO public.roadmaps (
  id, slug, title, description, domain, target_role, difficulty, duration_weeks, is_published
)
VALUES
  (
    'a0000000-0000-4000-8000-000000000001',
    'aptitude-preparation-roadmap',
    'Aptitude Preparation Roadmap',
    'Structured placement aptitude track progressing from Quantitative Aptitude fundamentals through Logical Reasoning and Verbal Ability.',
    'aptitude',
    'Software Engineer / Campus Placement',
    'medium',
    4,
    true
  ),
  (
    'b0000000-0000-4000-8000-000000000001',
    'technical-preparation-roadmap',
    'Technical Preparation Roadmap',
    'End-to-end computer science & engineering track covering Programming Fundamentals, OOP, DSA, DBMS, Operating Systems, and Computer Networks.',
    'technical',
    'Software Engineer / SDE',
    'medium',
    8,
    true
  )
ON CONFLICT (slug) DO NOTHING;

-- 5. Seed Aptitude Roadmap Topics (Quantitative Aptitude, Logical Reasoning, Verbal Ability)
INSERT INTO public.roadmap_items (
  id, roadmap_id, slug, category, title, description, learning_objectives, learning_content,
  domain, difficulty, estimated_minutes, sort_order, canonical_skill_id
)
SELECT
  v.id::uuid,
  r.id,
  v.slug,
  v.category,
  v.title,
  v.description,
  v.learning_objectives::jsonb,
  v.learning_content,
  'aptitude',
  v.difficulty,
  v.estimated_minutes,
  v.sort_order,
  cs.id
FROM (
  VALUES
    -- Quantitative Aptitude (1-10)
    (
      'a1000000-0000-4000-8000-000000000001',
      'number-system',
      'Quantitative Aptitude',
      'Number System',
      'Master divisibility rules, HCF/LCM, remainders, unit digits, and factors frequently tested in placement OAs.',
      '["Classify natural, integer, rational, and prime numbers","Apply divisibility rules for 2 through 11 quickly","Compute HCF, LCM, unit digits, and modular remainders"]'::text,
      'Key Concepts:
- Divisibility: A number is divisible by 3 or 9 if the sum of its digits is divisible by 3 or 9; by 11 if the alternating sum of digits is a multiple of 11.
- HCF × LCM = Product of two positive integers.
- Unit Digit Cyclicity: Powers of 2, 3, 7, 8 repeat in cycles of 4; powers of 4, 9 repeat in cycles of 2.
- Remainder Theorem: (a × b) mod n = ((a mod n) × (b mod n)) mod n.',
      'easy',
      35,
      1,
      'quantitative-aptitude'
    ),
    (
      'a1000000-0000-4000-8000-000000000002',
      'simplification',
      'Quantitative Aptitude',
      'Simplification',
      'Build speed and accuracy with BODMAS order of operations, fractions, surds, indices, and algebraic identities.',
      '["Apply BODMAS/PEMDAS without sign errors","Simplify nested fractions, surds, and exponent expressions","Use standard algebraic identities to factor numeric expressions"]'::text,
      'Key Concepts:
- BODMAS Priority: Brackets, Orders (powers/roots), Division/Multiplication (left to right), Addition/Subtraction (left to right).
- Essential Identities: (a+b)^2 - (a-b)^2 = 4ab; a^2 - b^2 = (a-b)(a+b); a^3 + b^3 = (a+b)(a^2 - ab + b^2).
- Surds & Indices: a^m × a^n = a^(m+n), (a^m)^n = a^(mn), a^(-n) = 1/a^n.',
      'easy',
      30,
      2,
      'quantitative-aptitude'
    ),
    (
      'a1000000-0000-4000-8000-000000000003',
      'percentages',
      'Quantitative Aptitude',
      'Percentages',
      'Convert seamlessly between percentages and fractions and solve successive percentage change and comparison problems.',
      '["Memorize key fraction-to-percentage equivalents","Compute percentage increase, decrease, and successive changes","Solve base-shift and reverse-percentage problems"]'::text,
      'Key Concepts:
- Fraction Shortcuts: 1/2=50%, 1/3=33.33%, 1/4=25%, 1/5=20%, 1/6=16.67%, 1/8=12.5%, 1/9=11.11%.
- Successive Change: Net % change for +a% followed by +b% is a + b + (ab/100).
- Base Shift: If A is x% more than B, then B is (x / (100 + x)) × 100% less than A.',
      'easy',
      35,
      3,
      'quantitative-aptitude'
    ),
    (
      'a1000000-0000-4000-8000-000000000004',
      'ratio-and-proportion',
      'Quantitative Aptitude',
      'Ratio and Proportion',
      'Combine multi-term ratios, solve partnership share splits, and apply direct/inverse variation rules.',
      '["Merge two ratios A:B and B:C into A:B:C","Apply componendo-dividendo and mean proportional formulas","Solve partnership profit distribution problems"]'::text,
      'Key Concepts:
- Combining Ratios: Scale the common term to the LCM of its values in both ratios.
- Proportion: If a:b :: c:d, then ad = bc. Mean proportional between a and b is sqrt(ab).
- Partnership: Profit share is proportional to (Capital Invested × Time Period).',
      'easy',
      35,
      4,
      'quantitative-aptitude'
    ),
    (
      'a1000000-0000-4000-8000-000000000005',
      'average',
      'Quantitative Aptitude',
      'Average',
      'Compute weighted averages, age-group shifts, and replacement effects without tedious summation.',
      '["Use assumed-mean deviation to compute averages rapidly","Solve inclusion, exclusion, and replacement questions","Compute weighted averages across combined groups"]'::text,
      'Key Concepts:
- Definition: Average = Sum of observations / Number of observations.
- Replacement Shortcut: New Value = Old Value + (Change in Average × Total Count).
- Weighted Average: (n1×A1 + n2×A2) / (n1 + n2).',
      'easy',
      30,
      5,
      'quantitative-aptitude'
    ),
    (
      'a1000000-0000-4000-8000-000000000006',
      'profit-and-loss',
      'Quantitative Aptitude',
      'Profit and Loss',
      'Analyze cost price, selling price, marked price, discounts, and dishonest-weight traps.',
      '["Calculate profit/loss percentage strictly on Cost Price","Relate Marked Price, Discount %, and Selling Price","Solve two-item equal-SP gain/loss problems"]'::text,
      'Key Concepts:
- Profit % = ((SP - CP) / CP) × 100; SP = CP × (1 + Profit%/100).
- Discount % is always calculated on Marked Price (MP): SP = MP × (1 - Discount%/100).
- Equal SP Trap: Selling two items at the same SP, one at x% gain and one at x% loss, always results in a net loss of (x/10)^2 %.',
      'medium',
      40,
      6,
      'quantitative-aptitude'
    ),
    (
      'a1000000-0000-4000-8000-000000000007',
      'simple-and-compound-interest',
      'Quantitative Aptitude',
      'Simple and Compound Interest',
      'Compare linear simple interest with compounding growth and compute multi-year CI-SI differences.',
      '["Compute Simple Interest and total amount cleanly","Apply compound interest formulas for annual and half-yearly compounding","Use the 2-year and 3-year CI-SI difference shortcuts"]'::text,
      'Key Concepts:
- Simple Interest: SI = (P × R × T) / 100.
- Compound Interest: A = P(1 + R/100)^T; CI = A - P.
- 2-Year Difference: CI - SI for 2 years = P × (R/100)^2.',
      'medium',
      40,
      7,
      'quantitative-aptitude'
    ),
    (
      'a1000000-0000-4000-8000-000000000008',
      'time-and-work',
      'Quantitative Aptitude',
      'Time and Work',
      'Use the LCM total-work unit method to solve combined effort, efficiency ratios, and alternate-day problems.',
      '["Model total work as LCM of individual completion times","Convert work rates to efficiency ratios","Solve leaving/joining mid-work and man-days problems"]'::text,
      'Key Concepts:
- Rate Method: If A finishes work in x days and B in y days, together they take (xy)/(x+y) days.
- LCM Method: Assume Total Work = LCM(times); Daily Efficiency = Total Work / Time.
- Chain Rule: (M1 × D1 × H1) / W1 = (M2 × D2 × H2) / W2.',
      'medium',
      45,
      8,
      'quantitative-aptitude'
    ),
    (
      'a1000000-0000-4000-8000-000000000009',
      'pipes-and-cisterns',
      'Quantitative Aptitude',
      'Pipes and Cisterns',
      'Apply positive inlet and negative outlet rates to solve tank-filling and leakage scenarios.',
      '["Model inlet pipes as positive work and outlet/leak pipes as negative work","Compute net fill time when multiple pipes operate in phases","Determine leak drain time from reduced fill efficiency"]'::text,
      'Key Concepts:
- Inlet vs Outlet: An inlet filling in x hours contributes +1/x per hour; an outlet emptying in y hours contributes -1/y per hour.
- Net Rate = Sum(inlet rates) - Sum(outlet rates). If positive, tank fills; if negative, tank empties.',
      'medium',
      35,
      9,
      'quantitative-aptitude'
    ),
    (
      'a1000000-0000-4000-8000-000000000010',
      'time-speed-and-distance',
      'Quantitative Aptitude',
      'Time, Speed and Distance',
      'Solve relative speed, trains crossing platforms, boats and streams, and average speed problems.',
      '["Convert between km/h and m/s accurately (× 5/18 and × 18/5)","Apply relative speed for same vs opposite directions","Solve trains and upstream/downstream boat problems"]'::text,
      'Key Concepts:
- Unit Conversion: 1 km/h = 5/18 m/s; 1 m/s = 18/5 km/h.
- Average Speed for equal distances at speeds u and v = 2uv / (u + v).
- Relative Speed: Opposite directions = u + v; Same direction = |u - v|.
- Boats & Streams: Downstream = b + s; Upstream = b - s.',
      'medium',
      45,
      10,
      'quantitative-aptitude'
    ),
    -- Logical Reasoning (11-17)
    (
      'a1000000-0000-4000-8000-000000000011',
      'number-series',
      'Logical Reasoning',
      'Number Series',
      'Identify arithmetic differences, geometric ratios, alternating patterns, squares/cubes, and wrong-term anomalies.',
      '["Compute first and second-order differences systematically","Spot alternating, Fibonacci, and prime-offset patterns","Identify wrong terms in complex numeric sequences"]'::text,
      'Key Concepts:
- Step 1: Check differences between consecutive terms (and second differences if growing steadily).
- Step 2: If growth is steep, test multiplication + offset (×2+1, ×3-2) or squares/cubes (n^2 ± k, n^3 ± k).
- Step 3: Check alternating odd/even index sub-series.',
      'easy',
      30,
      11,
      'logical-reasoning'
    ),
    (
      'a1000000-0000-4000-8000-000000000012',
      'coding-and-decoding',
      'Logical Reasoning',
      'Coding and Decoding',
      'Decode letter shifts, reverse alphabet positions, symbol substitutions, and sentence-level common-word codes.',
      '["Use EJOTY (5,10,15,20,25) to map alphabet positions instantly","Detect forward/backward shifts, pair swaps, and opposite letters","Solve matrix and fictitious-language word substitution codes"]'::text,
      'Key Concepts:
- Alphabet Positions: E=5, J=10, O=15, T=20, Y=25. Opposite pairs sum to 27 (A↔Z, B↔Y, C↔X...).
- Common Transforms: Constant shift (+k), alternating shifts (+1,-2,+3), reversal + shift, or vowel/consonant rules.',
      'easy',
      30,
      12,
      'logical-reasoning'
    ),
    (
      'a1000000-0000-4000-8000-000000000013',
      'blood-relations',
      'Logical Reasoning',
      'Blood Relations',
      'Construct clean family trees to resolve pointing-to-a-person statements and coded symbol relationships.',
      '["Draw generational family trees with clear gender and marriage markers","Backtrack pointing-based statements from the speaker","Evaluate coded relational expressions cleanly"]'::text,
      'Key Concepts:
- Diagram Notation: Use vertical lines for parent-child, double lines for spouses, single horizontal lines for siblings, and (+)/(-) for gender.
- Never assume gender from a person''s name unless explicitly stated or implied by words like brother/sister/mother/father.',
      'easy',
      30,
      13,
      'logical-reasoning'
    ),
    (
      'a1000000-0000-4000-8000-000000000014',
      'direction-sense',
      'Logical Reasoning',
      'Direction Sense',
      'Track multi-turn paths on cardinal/ordinal axes, compute shortest displacement via Pythagoras, and solve shadow puzzles.',
      '["Track net North-South and East-West displacements","Compute straight-line distance using Pythagoras theorem","Determine shadow directions based on morning vs evening sun"]'::text,
      'Key Concepts:
- Coordinate Approach: Track net Δx (East+, West-) and Δy (North+, South-); shortest distance = sqrt(Δx^2 + Δy^2).
- Shadows: Morning (sun in East) → shadows fall West. Evening (sun in West) → shadows fall East.',
      'easy',
      25,
      14,
      'logical-reasoning'
    ),
    (
      'a1000000-0000-4000-8000-000000000015',
      'seating-arrangement',
      'Logical Reasoning',
      'Seating Arrangement',
      'Solve linear, parallel-row, and circular (inward/outward facing) constraint puzzles systematically.',
      '["Anchor definite clues first before branching","Handle left/right orientation correctly for inward vs outward circular seating","Verify every constraint against the final arrangement"]'::text,
      'Key Concepts:
- Circular Facing Center: Left = Clockwise, Right = Counter-clockwise.
- Circular Facing Outward: Left = Counter-clockwise, Right = Clockwise.
- Strategy: Start with fixed positions or negative clues with the widest span, then chain relative clues.',
      'medium',
      45,
      15,
      'logical-reasoning'
    ),
    (
      'a1000000-0000-4000-8000-000000000016',
      'syllogisms',
      'Logical Reasoning',
      'Syllogisms',
      'Evaluate categorical statements (All, Some, No, Some Not) using Venn diagrams and possibility checks.',
      '["Draw minimal-overlap Venn diagrams for categorical statements","Distinguish definite conclusions from possibilities","Identify complementary Either-Or pairs accurately"]'::text,
      'Key Concepts:
- Definite Conclusion: Must hold true in ALL possible valid Venn diagrams of the premises.
- Either-Or Rule: Two conclusions form an Either-Or pair if both are individually false, share the same subject/predicate, and one is positive while the other is negative (e.g., Some + No, or All + Some Not).',
      'medium',
      40,
      16,
      'logical-reasoning'
    ),
    (
      'a1000000-0000-4000-8000-000000000017',
      'puzzles',
      'Logical Reasoning',
      'Puzzles',
      'Organize multi-attribute floor, scheduling, and selection puzzles into clean constraint grids.',
      '["Build structured tabular grids for multi-variable constraints","Eliminate invalid pairings using negative clues","Cross-check deduced assignments against all conditions"]'::text,
      'Key Concepts:
- Grid Method: Fix the most constrained dimension as rows (e.g., Floor 1–6 or Mon–Fri) and map other attributes as columns.
- Keep separate parallel cases whenever a single clue offers two possibilities, and prune contradictions early.',
      'hard',
      45,
      17,
      'logical-reasoning'
    ),
    -- Verbal Ability (18-22)
    (
      'a1000000-0000-4000-8000-000000000018',
      'reading-comprehension',
      'Verbal Ability',
      'Reading Comprehension',
      'Extract main ideas, author tone, and valid inferences from dense technical and analytical passages.',
      '["Identify the central thesis and paragraph transitions","Distinguish stated facts from valid inferences and extreme traps","Determine author tone (analytical, critical, neutral, laudatory)"]'::text,
      'Key Concepts:
- Active Reading: Summarize each paragraph''s role (claim, evidence, counterargument) in 5 words while reading.
- Eliminate Traps: Beware of options that are too extreme (always/never), outside the passage scope, or reverse cause-and-effect.',
      'medium',
      40,
      18,
      'verbal-ability'
    ),
    (
      'a1000000-0000-4000-8000-000000000019',
      'grammar',
      'Verbal Ability',
      'Grammar',
      'Master subject-verb agreement, tense consistency, modifiers, prepositions, and conditional clauses.',
      '["Match subjects and verbs across intervening prepositional phrases","Correct dangling modifiers and pronoun-antecedent mismatches","Apply standard conditional and subjunctive verb forms"]'::text,
      'Key Concepts:
- Subject-Verb Agreement: Collective nouns take singular verbs when acting as a unit; "Neither A nor B" agrees with B (the nearer subject).
- Prepositions & Modifiers: Keep modifiers immediately next to the noun they modify.',
      'easy',
      30,
      19,
      'verbal-ability'
    ),
    (
      'a1000000-0000-4000-8000-000000000020',
      'vocabulary',
      'Verbal Ability',
      'Vocabulary',
      'Use root words, prefixes, suffixes, and contextual clues to solve synonym, antonym, and cloze questions.',
      '["Decode unfamiliar words via Greek/Latin roots and prefixes","Use contrast and cause-effect sentence clues in fill-in-the-blanks","Distinguish subtle connotation differences"]'::text,
      'Key Concepts:
- Root Clues: "bene" (good), "mal" (bad), "ambi" (both), "chron" (time), "loqu" (speak), "mit/miss" (send).
- Context Signals: Words like "although", "yet", "however" signal contrast; "therefore", "consequently" signal continuation.',
      'easy',
      25,
      20,
      'verbal-ability'
    ),
    (
      'a1000000-0000-4000-8000-000000000021',
      'sentence-correction',
      'Verbal Ability',
      'Sentence Correction',
      'Spot parallelism errors, redundancy, faulty comparisons, and idiomatic usage in formal English sentences.',
      '["Enforce parallel structure in lists and correlative conjunctions","Fix faulty comparisons (comparing apples to apples)","Eliminate wordiness and redundant phrasing"]'::text,
      'Key Concepts:
- Parallelism: Items joined by "and", "or", "not only...but also" must share the same grammatical form.
- Comparisons: Ensure compared entities are parallel ("The population of Delhi is greater than that of Pune", not "than Pune").',
      'medium',
      30,
      21,
      'verbal-ability'
    ),
    (
      'a1000000-0000-4000-8000-000000000022',
      'para-jumbles',
      'Verbal Ability',
      'Para Jumbles',
      'Reconstruct coherent paragraphs using opening-sentence cues, pronoun antecedents, and logical connectors.',
      '["Locate the independent opening sentence introducing the topic","Link mandatory pairs via pronoun references and acronyms","Verify chronological and cause-effect flow"]'::text,
      'Key Concepts:
- Opening Sentence: Usually introduces the main noun/concept without starting with "However", "Therefore", "This", or unanchored pronouns ("He", "They").
- Mandatory Pairs: Full name before acronym; cause before effect; general statement before specific example.',
      'medium',
      35,
      22,
      'verbal-ability'
    )
) AS v(id, slug, category, title, description, learning_objectives, learning_content, difficulty, estimated_minutes, sort_order, skill_slug)
JOIN public.roadmaps r ON r.slug = 'aptitude-preparation-roadmap'
LEFT JOIN public.canonical_skills cs ON cs.slug = v.skill_slug
ON CONFLICT (id) DO NOTHING;

-- 6. Seed Technical Roadmap Topics (Programming Fundamentals, OOP, DSA, DBMS, OS, Computer Networks)
INSERT INTO public.roadmap_items (
  id, roadmap_id, slug, category, title, description, learning_objectives, learning_content,
  domain, difficulty, estimated_minutes, sort_order, canonical_skill_id
)
SELECT
  v.id::uuid,
  r.id,
  v.slug,
  v.category,
  v.title,
  v.description,
  v.learning_objectives::jsonb,
  v.learning_content,
  'technical',
  v.difficulty,
  v.estimated_minutes,
  v.sort_order,
  cs.id
FROM (
  VALUES
    -- Programming Fundamentals (1-5)
    (
      'b1000000-0000-4000-8000-000000000001',
      'variables-and-data-types',
      'Programming Fundamentals',
      'Variables and Data Types',
      'Understand primitive vs reference types, memory representation, scope, lifetime, and type casting.',
      '["Distinguish stack-allocated primitives from heap-allocated references","Understand integer overflow, signed/unsigned ranges, and floating-point precision","Reason about variable scope, shadowing, and implicit vs explicit casting"]'::text,
      'Core Study Notes:
- Primitive types (int, float, char, boolean) store values directly; reference types store memory addresses pointing to heap objects.
- Watch out for integer overflow (e.g., 32-bit signed max 2,147,483,647) and floating-point rounding (0.1 + 0.2 != 0.3 in IEEE-754).
- Lexical scope determines where an identifier is visible; storage duration determines how long it lives in memory.',
      'easy',
      30,
      1,
      'programming-fundamentals'
    ),
    (
      'b1000000-0000-4000-8000-000000000002',
      'operators',
      'Programming Fundamentals',
      'Operators',
      'Master arithmetic, relational, logical short-circuiting, bitwise operators, and operator precedence.',
      '["Predict short-circuit evaluation in && and || expressions","Apply bitwise operations (&, |, ^, <<, >>) for flags and parity checks","Resolve precedence and associativity ambiguities cleanly"]'::text,
      'Core Study Notes:
- Bitwise Tricks: x & 1 checks odd/even; x & (x - 1) clears the lowest set bit (powers of 2 satisfy x > 0 && (x & (x-1)) == 0); x ^ x = 0.
- Short-Circuiting: In (A && B), B is skipped if A is false; in (A || B), B is skipped if A is true.
- Pre-increment (++i) increments then yields the new value; post-increment (i++) yields the old value then increments.',
      'easy',
      25,
      2,
      'programming-fundamentals'
    ),
    (
      'b1000000-0000-4000-8000-000000000003',
      'control-statements',
      'Programming Fundamentals',
      'Control Statements',
      'Structure program flow using conditionals, switch dispatch, loops, break/continue, and loop invariants.',
      '["Choose cleanly between if-else chains and switch statements","Avoid off-by-one boundary bugs in for/while/do-while loops","Analyze nested loop time complexity"]'::text,
      'Core Study Notes:
- Loop Invariant: A condition that holds before and after each iteration, used to prove loop correctness (e.g., binary search bounds).
- Switch fall-through: Remember explicit break/return in C/C++/Java switch cases to prevent unintended fall-through.
- Early return / guard clauses keep conditional nesting shallow and readable.',
      'easy',
      25,
      3,
      'programming-fundamentals'
    ),
    (
      'b1000000-0000-4000-8000-000000000004',
      'functions',
      'Programming Fundamentals',
      'Functions',
      'Understand call stack frames, pass-by-value vs pass-by-reference, pure functions, and modular decomposition.',
      '["Trace activation records on the program call stack","Distinguish pass-by-value, pass-by-reference, and passing object references by value","Design cohesive, single-responsibility functions"]'::text,
      'Core Study Notes:
- Call Stack: Each function invocation pushes a stack frame holding parameters, local variables, and the return address.
- Parameter Passing: C++ supports true pass-by-value and pass-by-reference (&); Java/Python/JS pass object references by value (mutating the object is visible, reassigning the parameter is local).',
      'easy',
      30,
      4,
      'programming-fundamentals'
    ),
    (
      'b1000000-0000-4000-8000-000000000005',
      'recursion',
      'Programming Fundamentals',
      'Recursion',
      'Formulate base cases and recurrence relations, trace recursion trees, and understand stack space overhead.',
      '["Identify valid base cases to guarantee termination","Trace recursion trees to measure time and auxiliary stack space","Convert simple tail/linear recursion into iterative loops"]'::text,
      'Core Study Notes:
- Every recursive solution needs: (1) Base case(s) that terminate without recursing, and (2) Recursive step(s) moving strictly toward a base case.
- Space Complexity: Recursion uses O(depth) call stack frames; excessive depth triggers a Stack Overflow.
- Overlapping subproblems in naive recursion (e.g., Fibonacci) lead to exponential time unless memoized.',
      'medium',
      45,
      5,
      'programming-fundamentals'
    ),
    -- Object-Oriented Programming (6-10)
    (
      'b1000000-0000-4000-8000-000000000006',
      'classes-and-objects',
      'Object-Oriented Programming',
      'Classes and Objects',
      'Model domain entities with classes, constructors, destructors, static members, and this/self pointers.',
      '["Differentiate class blueprints from runtime object instances","Explain constructors, copy constructors, and destructors/GC","Distinguish instance members from static/class-level members"]'::text,
      'Core Study Notes:
- Class vs Object: A class defines state (fields) and behavior (methods); an object is an allocated instance at runtime.
- Constructors initialize invariants upon creation; C++ destructors (~Class) release RAII resources deterministically, whereas Java/Python rely on garbage collection + try-with-resources/context managers.',
      'easy',
      35,
      6,
      'oop'
    ),
    (
      'b1000000-0000-4000-8000-000000000007',
      'inheritance',
      'Object-Oriented Programming',
      'Inheritance',
      'Understand IS-A hierarchies, method overriding, constructor chaining, diamond problem, and composition vs inheritance.',
      '["Apply single, multilevel, and hierarchical inheritance appropriately","Explain the diamond problem and how C++ virtual inheritance / Java interfaces solve it","Favor composition over inheritance when sharing behavior across unrelated types"]'::text,
      'Core Study Notes:
- Inheritance models an IS-A relationship and allows subclasses to reuse and specialize parent behavior.
- Diamond Problem: Ambiguity when class D inherits from B and C, both inheriting from A. Solved via virtual base classes in C++ or interface default-method resolution in Java.
- Composition (HAS-A) avoids fragile base-class coupling.',
      'medium',
      40,
      7,
      'oop'
    ),
    (
      'b1000000-0000-4000-8000-000000000008',
      'polymorphism',
      'Object-Oriented Programming',
      'Polymorphism',
      'Compare compile-time polymorphism (overloading) with runtime polymorphism (virtual dispatch / overriding).',
      '["Distinguish method overloading from method overriding","Explain vtable/vptr dynamic dispatch in C++ and virtual methods in Java","Understand why base class destructors should be virtual in C++"]'::text,
      'Core Study Notes:
- Compile-Time (Static): Function/operator overloading resolved at compile time via parameter signatures.
- Runtime (Dynamic): Method overriding resolved via dynamic dispatch (vtable lookup) based on the actual runtime object type rather than the pointer/reference type.',
      'medium',
      40,
      8,
      'oop'
    ),
    (
      'b1000000-0000-4000-8000-000000000009',
      'encapsulation',
      'Object-Oriented Programming',
      'Encapsulation',
      'Protect object invariants using access modifiers, controlled getters/setters, and cohesive module boundaries.',
      '["Use private, protected, and public visibility modifiers intentionally","Protect class invariants rather than exposing raw mutable internals","Connect encapsulation to maintainability and loose coupling"]'::text,
      'Core Study Notes:
- Encapsulation bundles data and the methods operating on it while restricting direct external access to internal state.
- Good encapsulation exposes behavior (e.g., account.withdraw(amount)) rather than raw mutators that bypass validation.',
      'easy',
      30,
      9,
      'oop'
    ),
    (
      'b1000000-0000-4000-8000-000000000010',
      'abstraction',
      'Object-Oriented Programming',
      'Abstraction',
      'Design clean contracts using abstract classes and interfaces to decouple callers from implementation details.',
      '["Contrast abstract classes with interfaces across C++/Java","Separate public interface contracts from concrete implementations","Apply Dependency Inversion Principle (SOLID) using abstractions"]'::text,
      'Core Study Notes:
- Abstraction hides implementation complexity behind a clear contract (what an object does, not how it does it).
- Abstract Class vs Interface: Abstract classes can hold shared state and partial implementation; interfaces define pure capability contracts and support multiple inheritance of type.',
      'medium',
      35,
      10,
      'oop'
    ),
    -- Data Structures and Algorithms (11-19)
    (
      'b1000000-0000-4000-8000-000000000011',
      'arrays',
      'Data Structures and Algorithms',
      'Arrays',
      'Master contiguous memory indexing, two pointers, sliding window, prefix sums, and Kadane''s algorithm.',
      '["Analyze O(1) random access vs O(n) middle insertion/deletion","Solve subarray problems using prefix sums and sliding windows","Apply two-pointer partitioning and Dutch National Flag patterns"]'::text,
      'Core Study Notes:
- Contiguous memory enables O(1) indexing and strong CPU cache locality.
- Key Patterns: Prefix sums for range queries, sliding window for contiguous subarrays, two pointers for sorted pair/triplet problems, Kadane''s algorithm for maximum subarray sum in O(n).',
      'easy',
      45,
      11,
      'arrays'
    ),
    (
      'b1000000-0000-4000-8000-000000000012',
      'strings',
      'Data Structures and Algorithms',
      'Strings',
      'Handle immutability, character frequency maps, palindrome expansion, anagram checks, and pattern matching.',
      '["Understand immutable strings vs mutable StringBuilder/buffers","Solve anagram and substring window problems using frequency arrays","Explain KMP prefix-function intuition for O(n+m) matching"]'::text,
      'Core Study Notes:
- String concatenation inside a loop is O(n^2) in languages with immutable strings (Java/Python); use StringBuilder or list join for O(n).
- Frequency maps of size 26/128 turn anagram and sliding-window character problems into O(n) time, O(1) space.',
      'easy',
      40,
      12,
      'strings'
    ),
    (
      'b1000000-0000-4000-8000-000000000013',
      'linked-lists',
      'Data Structures and Algorithms',
      'Linked Lists',
      'Implement pointer manipulation, in-place reversal, Floyd''s cycle detection, and LRU cache foundations.',
      '["Compare singly, doubly, and circular linked lists against arrays","Reverse lists iteratively and recursively without losing pointers","Apply fast/slow pointers for midpoint and cycle detection"]'::text,
      'Core Study Notes:
- O(1) insert/delete given a node pointer, but O(n) sequential search and higher pointer memory overhead.
- Dummy Head Node: Simplifies edge cases when inserting/deleting at the head.
- Floyd''s Tortoise & Hare detects cycles in O(n) time and O(1) space.',
      'medium',
      45,
      13,
      'linked-lists'
    ),
    (
      'b1000000-0000-4000-8000-000000000014',
      'stacks-and-queues',
      'Data Structures and Algorithms',
      'Stacks and Queues',
      'Apply LIFO/FIFO structures, monotonic stacks, circular buffers, deques, and BFS level traversal.',
      '["Implement stacks and queues with arrays and linked lists","Solve next-greater-element and histogram problems with monotonic stacks","Use queues/deques for BFS and sliding-window maximum"]'::text,
      'Core Study Notes:
- Stack (LIFO): Function calls, balanced parentheses, undo history, monotonic stack (next greater/smaller element in O(n)).
- Queue (FIFO) & Deque: Task scheduling, BFS shortest path in unweighted graphs, sliding-window maximum in O(n) using a monotonic deque.',
      'medium',
      45,
      14,
      'stacks-queues'
    ),
    (
      'b1000000-0000-4000-8000-000000000015',
      'trees',
      'Data Structures and Algorithms',
      'Trees',
      'Traverse binary trees (DFS/BFS), enforce BST invariants, compute LCA, and apply heaps and tries.',
      '["Perform preorder, inorder, postorder, and level-order traversals","Validate and query Binary Search Trees in O(h) time","Use min/max heaps (priority queues) for top-k and median problems"]'::text,
      'Core Study Notes:
- Inorder traversal of a BST visits nodes in sorted ascending order.
- Height-balanced trees (AVL/Red-Black) keep height O(log n), avoiding O(n) skewed degradation.
- Binary Heap: Stored compactly in an array; insert/extract-min take O(log n), peek takes O(1).',
      'medium',
      60,
      15,
      'trees'
    ),
    (
      'b1000000-0000-4000-8000-000000000016',
      'graphs',
      'Data Structures and Algorithms',
      'Graphs',
      'Model networks with adjacency lists, traverse via BFS/DFS, order DAGs topologically, and find shortest paths.',
      '["Compare adjacency list O(V+E) vs adjacency matrix O(V^2) representations","Detect cycles in directed and undirected graphs","Apply Kahn''s topological sort, Dijkstra, and Union-Find (DSU)"]'::text,
      'Core Study Notes:
- BFS finds shortest paths in unweighted graphs; Dijkstra finds shortest paths with non-negative weights in O((V+E) log V).
- Cycle Detection: Undirected uses parent tracking in DFS/DSU; Directed uses 3-color recursion stack (visiting vs visited).
- Topological Sort applies strictly to Directed Acyclic Graphs (DAGs).',
      'hard',
      65,
      16,
      'graphs'
    ),
    (
      'b1000000-0000-4000-8000-000000000017',
      'sorting',
      'Data Structures and Algorithms',
      'Sorting',
      'Analyze Merge Sort, Quick Sort, Heap Sort, Counting Sort, stability, and time/space trade-offs.',
      '["Compare O(n log n) comparison sorts by stability and worst-case bounds","Explain Quick Sort partitioning and pivot randomization","Know when non-comparison sorts (Counting/Radix) achieve O(n)"]'::text,
      'Core Study Notes:
- Merge Sort: Guaranteed O(n log n) worst case, stable, O(n) extra space (ideal for linked lists & external sort).
- Quick Sort: O(n log n) average, O(n^2) worst case (mitigated via randomized pivot), in-place O(log n) stack, not stable.
- Lower Bound: Any comparison-based sort requires Ω(n log n) comparisons in the worst case.',
      'medium',
      45,
      17,
      'sorting-searching'
    ),
    (
      'b1000000-0000-4000-8000-000000000018',
      'searching',
      'Data Structures and Algorithms',
      'Searching',
      'Apply binary search on sorted arrays, rotated arrays, and monotonic answer spaces.',
      '["Write bug-free binary search with lower/upper bound variants","Search rotated sorted arrays and peak elements in O(log n)","Apply Binary Search on Answer to monotonic optimization problems"]'::text,
      'Core Study Notes:
- Midpoint Safety: Use mid = low + Math.floor((high - low) / 2) to avoid integer overflow.
- Binary Search on Answer: Whenever a feasibility predicate P(x) is monotonic (false...false, true...true), binary search finds the minimum valid x in O(log(range) × checkCost).',
      'easy',
      40,
      18,
      'sorting-searching'
    ),
    (
      'b1000000-0000-4000-8000-000000000019',
      'dynamic-programming',
      'Data Structures and Algorithms',
      'Dynamic Programming',
      'Identify optimal substructure and overlapping subproblems; build memoized and bottom-up DP tables.',
      '["Identify DP state variables and recurrence transitions","Convert top-down memoization to space-optimized bottom-up tabulation","Recognize 1D, 2D grid, knapsack, and LIS/LCS DP patterns"]'::text,
      'Core Study Notes:
- Two Prerequisites: (1) Optimal Substructure and (2) Overlapping Subproblems.
- Systematic 4-Step Method: Define state meaning → Write recurrence + base cases → Choose iteration order → Optimize space if rows depend only on the previous row.',
      'hard',
      75,
      19,
      'dynamic-programming'
    ),
    -- Database Management Systems (20-25)
    (
      'b1000000-0000-4000-8000-000000000020',
      'dbms-fundamentals',
      'Database Management Systems',
      'DBMS Fundamentals',
      'Understand relational models, schemas, three-level architecture, data independence, and SQL execution.',
      '["Contrast DBMS against flat file systems","Explain logical vs physical data independence","Trace SQL logical query evaluation order (FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY)"]'::text,
      'Core Study Notes:
- Three-Schema Architecture: External (views), Conceptual (logical tables/constraints), Internal (physical storage/indexes).
- Logical Query Order: FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT. That is why column aliases defined in SELECT cannot be filtered in WHERE.',
      'easy',
      35,
      20,
      'dbms'
    ),
    (
      'b1000000-0000-4000-8000-000000000021',
      'normalization',
      'Database Management Systems',
      'Normalization',
      'Eliminate update, insertion, and deletion anomalies using 1NF, 2NF, 3NF, and BCNF.',
      '["Identify functional dependencies and candidate keys","Decompose tables to 1NF, 2NF, 3NF, and BCNF","Evaluate when controlled denormalization is justified for read performance"]'::text,
      'Core Study Notes:
- 1NF: Atomic column values, no repeating groups.
- 2NF: In 1NF and no partial dependency (non-prime attribute depending on part of a composite candidate key).
- 3NF: In 2NF and no transitive dependency among non-prime attributes.
- BCNF: For every non-trivial functional dependency X → Y, X must be a superkey.',
      'medium',
      45,
      21,
      'dbms'
    ),
    (
      'b1000000-0000-4000-8000-000000000022',
      'keys',
      'Database Management Systems',
      'Keys',
      'Differentiate superkey, candidate key, primary key, alternate key, foreign key, and composite keys.',
      '["Distinguish superkey vs minimal candidate key","Enforce entity integrity (PK) and referential integrity (FK)","Understand ON DELETE CASCADE / SET NULL / RESTRICT semantics"]'::text,
      'Core Study Notes:
- Superkey: Any attribute set that uniquely identifies a tuple.
- Candidate Key: A minimal superkey (no proper subset is a superkey).
- Primary Key: Chosen candidate key (NOT NULL + UNIQUE). Foreign Key references a PK/UNIQUE key in another table to enforce referential integrity.',
      'easy',
      30,
      22,
      'dbms'
    ),
    (
      'b1000000-0000-4000-8000-000000000023',
      'joins',
      'Database Management Systems',
      'Joins',
      'Write accurate INNER, LEFT, RIGHT, FULL OUTER, CROSS, and SELF JOIN queries and reason about NULLs.',
      '["Predict row counts for INNER, LEFT, RIGHT, and FULL OUTER joins","Use SELF JOIN for hierarchical/comparison queries","Avoid inadvertently turning a LEFT JOIN into an INNER JOIN via WHERE filters"]'::text,
      'Core Study Notes:
- INNER JOIN returns only matching pairs; LEFT JOIN preserves all left rows (filling unmatched right columns with NULL).
- Common SQL Trap: Filtering on right_table.col = X in the WHERE clause discards NULL-padded rows and converts a LEFT JOIN into an INNER JOIN; place right-table filters in the ON clause instead.',
      'medium',
      40,
      23,
      'sql'
    ),
    (
      'b1000000-0000-4000-8000-000000000024',
      'transactions',
      'Database Management Systems',
      'Transactions',
      'Explain ACID properties, concurrency anomalies (dirty/non-repeatable/phantom reads), and isolation levels.',
      '["Explain Atomicity, Consistency, Isolation, and Durability","Identify dirty reads, non-repeatable reads, and phantom reads","Compare Read Committed, Repeatable Read, and Serializable isolation"]'::text,
      'Core Study Notes:
- ACID: Atomicity (all-or-nothing via undo log), Consistency (invariants preserved), Isolation (concurrent transactions appear serialized), Durability (committed writes survive crashes via WAL).
- Isolation Trade-off: Higher isolation prevents anomalies (phantom reads) at the cost of higher lock contention or serialization retries.',
      'medium',
      45,
      24,
      'dbms'
    ),
    (
      'b1000000-0000-4000-8000-000000000025',
      'indexing',
      'Database Management Systems',
      'Indexing',
      'Understand B+ Trees, clustered vs non-clustered indexes, composite index column order, and query plans.',
      '["Explain why B+ Trees outperform binary trees and hash indexes for range scans","Contrast clustered (physical row order) vs secondary indexes","Apply leftmost-prefix rule for composite indexes"]'::text,
      'Core Study Notes:
- B+ Tree: High branching factor minimizes disk I/O depth; all data pointers sit in linked leaf pages for fast range scans.
- Leftmost Prefix Rule: An index on (a, b, c) accelerates queries filtering on (a), (a, b), or (a, b, c), but not (b) alone.
- Trade-off: Indexes speed up SELECT/WHERE/ORDER BY but add write overhead to INSERT/UPDATE/DELETE.',
      'medium',
      45,
      25,
      'dbms'
    ),
    -- Operating Systems (26-30)
    (
      'b1000000-0000-4000-8000-000000000026',
      'processes-and-threads',
      'Operating Systems',
      'Processes and Threads',
      'Contrast process address-space isolation with lightweight thread sharing, PCB, and context switching.',
      '["Compare memory isolation in processes vs shared heap/globals in threads","Trace process state transitions (New, Ready, Running, Waiting, Terminated)","Explain context switch costs and user vs kernel threads"]'::text,
      'Core Study Notes:
- Process: Independent unit with its own virtual address space, file descriptors, and PCB; IPC requires pipes/sockets/shared memory.
- Thread: Shares code, heap, and open files within a process, while keeping its own stack, registers, and program counter.',
      'easy',
      35,
      26,
      'operating-systems'
    ),
    (
      'b1000000-0000-4000-8000-000000000027',
      'cpu-scheduling',
      'Operating Systems',
      'CPU Scheduling',
      'Evaluate FCFS, SJF, SRTF, Round Robin, and Priority scheduling across turnaround, waiting, and response time.',
      '["Compute Turnaround Time (CT - AT) and Waiting Time (TAT - BT)","Compare preemptive vs non-preemptive scheduling trade-offs","Explain convoy effect, starvation, and aging"]'::text,
      'Core Study Notes:
- Formulas: Turnaround Time = Completion - Arrival; Waiting Time = Turnaround - Burst.
- SJF minimizes average waiting time but risks starvation of long jobs (solved via aging).
- Round Robin ensures bounded response time for interactive systems; too-small quantum increases context-switch overhead.',
      'medium',
      40,
      27,
      'operating-systems'
    ),
    (
      'b1000000-0000-4000-8000-000000000028',
      'deadlocks',
      'Operating Systems',
      'Deadlocks',
      'Analyze Coffman''s 4 necessary conditions and compare prevention, Banker''s avoidance, detection, and recovery.',
      '["State the 4 Coffman conditions required for deadlock","Explain how breaking circular wait (resource ordering) prevents deadlock","Trace Banker''s safety algorithm conceptually"]'::text,
      'Core Study Notes:
- Four Necessary Conditions: (1) Mutual Exclusion, (2) Hold and Wait, (3) No Preemption, (4) Circular Wait.
- Prevention breaks at least one condition (e.g., enforce global lock acquisition order to eliminate Circular Wait).
- Avoidance (Banker''s Algorithm) checks whether granting a request keeps the system in a safe sequence.',
      'medium',
      40,
      28,
      'operating-systems'
    ),
    (
      'b1000000-0000-4000-8000-000000000029',
      'memory-management',
      'Operating Systems',
      'Memory Management',
      'Understand virtual memory, paging, page tables, TLB caching, page faults, and replacement policies.',
      '["Translate virtual addresses to physical frames using page tables and TLB","Distinguish internal vs external fragmentation","Trace FIFO, Optimal, and LRU page replacement and Belady''s anomaly"]'::text,
      'Core Study Notes:
- Paging eliminates external fragmentation by dividing virtual memory into fixed-size pages and physical RAM into frames.
- TLB (Translation Lookaside Buffer) caches recent virtual-to-physical mappings for fast address translation.
- Thrashing occurs when active working sets exceed physical frames, causing constant page faults.',
      'hard',
      50,
      29,
      'operating-systems'
    ),
    (
      'b1000000-0000-4000-8000-000000000030',
      'synchronization',
      'Operating Systems',
      'Synchronization',
      'Solve race conditions and critical-section problems using mutexes, semaphores, and condition variables.',
      '["Identify race conditions and critical section requirements","Contrast binary mutexes (ownership) with counting semaphores (signaling)","Reason about Producer-Consumer and Readers-Writers synchronization"]'::text,
      'Core Study Notes:
- Critical Section Requirements: Mutual Exclusion, Progress, and Bounded Waiting.
- Mutex vs Semaphore: A mutex has lock ownership (only the acquiring thread unlocks it); a semaphore is a signaling counter (wait/P decrements, signal/V increments).',
      'medium',
      45,
      30,
      'operating-systems'
    ),
    -- Computer Networks (31-35)
    (
      'b1000000-0000-4000-8000-000000000031',
      'osi-model',
      'Computer Networks',
      'OSI Model',
      'Understand the 7 OSI layers, encapsulation/decapsulation, and which devices and protocols operate at each layer.',
      '["List all 7 OSI layers and their core responsibilities","Map switches (L2), routers (L3), and gateways (L7) to layers","Trace PDU encapsulation from application data down to bits"]'::text,
      'Core Study Notes:
- 7 Layers (Top to Bottom): Application, Presentation, Session, Transport (Segments), Network (Packets), Data Link (Frames), Physical (Bits).
- L2 Switches forward via MAC addresses; L3 Routers route packets across subnets via IP addresses.',
      'easy',
      35,
      31,
      'computer-networks'
    ),
    (
      'b1000000-0000-4000-8000-000000000032',
      'tcp-ip',
      'Computer Networks',
      'TCP/IP',
      'Compare TCP vs UDP, trace the 3-way handshake and 4-way teardown, and understand flow/congestion control.',
      '["Contrast reliable connection-oriented TCP with low-overhead UDP","Trace SYN, SYN-ACK, ACK 3-way handshake and TIME_WAIT","Distinguish flow control (rwnd) from congestion control (cwnd)"]'::text,
      'Core Study Notes:
- TCP Guarantees: Ordered, reliable, byte-stream delivery via sequence numbers, ACKs, and retransmission; uses 3-way handshake (SYN → SYN-ACK → ACK).
- UDP: Connectionless, minimal header, no ordering/retransmission — ideal for DNS lookups, live streaming, and gaming.',
      'medium',
      45,
      32,
      'computer-networks'
    ),
    (
      'b1000000-0000-4000-8000-000000000033',
      'http-and-https',
      'Computer Networks',
      'HTTP and HTTPS',
      'Master HTTP methods, idempotency, status codes, persistent connections, and TLS encryption handshake.',
      '["Classify HTTP methods by safety and idempotency","Interpret 2xx, 3xx, 4xx, and 5xx HTTP status codes","Explain how HTTPS/TLS combines asymmetric key exchange with symmetric encryption"]'::text,
      'Core Study Notes:
- Idempotent Methods: GET, PUT, DELETE (repeating has the same server state effect); POST is not idempotent.
- HTTPS: Uses TLS handshake to verify server identity via X.509 certificates and negotiate a fast symmetric session key (AES/ChaCha20).',
      'easy',
      35,
      33,
      'computer-networks'
    ),
    (
      'b1000000-0000-4000-8000-000000000034',
      'dns',
      'Computer Networks',
      'DNS',
      'Trace recursive vs iterative DNS resolution across Root, TLD, and Authoritative nameservers plus caching TTL.',
      '["Trace a browser DNS lookup from local cache to authoritative server","Distinguish A, AAAA, CNAME, MX, and NS record types","Explain how DNS TTL balances propagation latency vs query load"]'::text,
      'Core Study Notes:
- Resolution Path: Browser/OS cache → Recursive Resolver → Root NS → TLD NS (.com) → Authoritative NS → IP returned and cached for TTL seconds.
- CNAME maps an alias domain to another canonical domain name; A maps to IPv4; AAAA maps to IPv6.',
      'easy',
      30,
      34,
      'computer-networks'
    ),
    (
      'b1000000-0000-4000-8000-000000000035',
      'network-protocols',
      'Computer Networks',
      'Network Protocols',
      'Connect DHCP, ARP, ICMP, NAT, SMTP/IMAP, and WebSockets in real-world network communication.',
      '["Explain how ARP maps IP addresses to MAC addresses on a LAN","Understand how DHCP assigns dynamic IP, subnet mask, and gateway","Explain NAT traversal and ICMP (ping/traceroute) roles"]'::text,
      'Core Study Notes:
- ARP resolves an IPv4 address on the local subnet into a Layer-2 MAC address via broadcast request.
- DHCP (DORA: Discover, Offer, Request, Ack) leases IP configuration dynamically over UDP.
- NAT translates private LAN IPs (192.168.x.x / 10.x.x.x) to a public IP at the router boundary.',
      'medium',
      35,
      35,
      'computer-networks'
    )
) AS v(id, slug, category, title, description, learning_objectives, learning_content, difficulty, estimated_minutes, sort_order, skill_slug)
JOIN public.roadmaps r ON r.slug = 'technical-preparation-roadmap'
LEFT JOIN public.canonical_skills cs ON cs.slug = v.skill_slug
ON CONFLICT (id) DO NOTHING;

-- 7. Seed Published Aptitude Practice Questions (linked to roadmap_item_id) + Protected Answer Keys
INSERT INTO public.questions (
  id, slug, title, prompt, domain, difficulty, options, is_published, roadmap_item_id, canonical_skill_id
)
SELECT
  v.id::uuid,
  v.slug,
  v.title,
  v.prompt,
  'aptitude',
  v.difficulty,
  v.options::jsonb,
  true,
  ri.id,
  ri.canonical_skill_id
FROM (
  VALUES
    (
      'a2000000-0000-4000-8000-000000000001',
      'apt-number-system-unit-digit',
      'Unit Digit of Power Expression',
      'What is the unit digit of 7^23 × 3^14?',
      'easy',
      '{"category": "Quantitative Aptitude", "topic": "Number System", "choices": [{"id": "a", "text": "1"}, {"id": "b", "text": "3"}, {"id": "c", "text": "7"}, {"id": "d", "text": "9"}]}'::text,
      'number-system'
    ),
    (
      'a2000000-0000-4000-8000-000000000002',
      'apt-simplification-bodmas',
      'Order of Operations Simplification',
      'Evaluate: 48 ÷ 6 × 2 + (15 - 3^2) × 4.',
      'easy',
      '{"category": "Quantitative Aptitude", "topic": "Simplification", "choices": [{"id": "a", "text": "28"}, {"id": "b", "text": "40"}, {"id": "c", "text": "36"}, {"id": "d", "text": "44"}]}'::text,
      'simplification'
    ),
    (
      'a2000000-0000-4000-8000-000000000003',
      'apt-percentages-successive',
      'Successive Percentage Change',
      'A salary is increased by 20% and then decreased by 20%. What is the net percentage change?',
      'easy',
      '{"category": "Quantitative Aptitude", "topic": "Percentages", "choices": [{"id": "a", "text": "0% (No change)"}, {"id": "b", "text": "4% decrease"}, {"id": "c", "text": "4% increase"}, {"id": "d", "text": "2% decrease"}]}'::text,
      'percentages'
    ),
    (
      'a2000000-0000-4000-8000-000000000004',
      'apt-ratio-combine',
      'Combining Three-Term Ratios',
      'If A : B = 2 : 3 and B : C = 4 : 5, what is A : B : C?',
      'easy',
      '{"category": "Quantitative Aptitude", "topic": "Ratio and Proportion", "choices": [{"id": "a", "text": "8 : 12 : 15"}, {"id": "b", "text": "2 : 4 : 5"}, {"id": "c", "text": "6 : 12 : 15"}, {"id": "d", "text": "8 : 15 : 12"}]}'::text,
      'ratio-and-proportion'
    ),
    (
      'a2000000-0000-4000-8000-000000000005',
      'apt-average-replacement',
      'Average After Replacement',
      'The average weight of 8 students increases by 1.5 kg when a student weighing 52 kg is replaced by a new student. What is the weight of the new student?',
      'easy',
      '{"category": "Quantitative Aptitude", "topic": "Average", "choices": [{"id": "a", "text": "60 kg"}, {"id": "b", "text": "62 kg"}, {"id": "c", "text": "64 kg"}, {"id": "d", "text": "66 kg"}]}'::text,
      'average'
    ),
    (
      'a2000000-0000-4000-8000-000000000006',
      'apt-profit-loss-markup',
      'Markup and Discount Profit',
      'A shopkeeper marks an item 40% above cost price and allows a 20% discount. What is the profit percentage?',
      'medium',
      '{"category": "Quantitative Aptitude", "topic": "Profit and Loss", "choices": [{"id": "a", "text": "10%"}, {"id": "b", "text": "12%"}, {"id": "c", "text": "15%"}, {"id": "d", "text": "20%"}]}'::text,
      'profit-and-loss'
    ),
    (
      'a2000000-0000-4000-8000-000000000007',
      'apt-ci-si-difference',
      'Two-Year CI and SI Difference',
      'Find the difference between Compound Interest and Simple Interest on Rs. 10,000 for 2 years at 10% per annum compounded annually.',
      'medium',
      '{"category": "Quantitative Aptitude", "topic": "Simple and Compound Interest", "choices": [{"id": "a", "text": "Rs. 50"}, {"id": "b", "text": "Rs. 100"}, {"id": "c", "text": "Rs. 150"}, {"id": "d", "text": "Rs. 200"}]}'::text,
      'simple-and-compound-interest'
    ),
    (
      'a2000000-0000-4000-8000-000000000008',
      'apt-time-and-work-combined',
      'Combined Time and Work',
      'A can complete a project in 12 days and B can complete it in 18 days. Working together, in how many days will they finish the project?',
      'medium',
      '{"category": "Quantitative Aptitude", "topic": "Time and Work", "choices": [{"id": "a", "text": "6.5 days"}, {"id": "b", "text": "7.2 days"}, {"id": "c", "text": "8.0 days"}, {"id": "d", "text": "9.0 days"}]}'::text,
      'time-and-work'
    ),
    (
      'a2000000-0000-4000-8000-000000000009',
      'apt-pipes-cisterns-leak',
      'Inlet and Outlet Pipe Rate',
      'Pipe A fills a tank in 10 hours while Pipe B empties it in 15 hours. If both are opened together, how long will it take to fill the tank?',
      'medium',
      '{"category": "Quantitative Aptitude", "topic": "Pipes and Cisterns", "choices": [{"id": "a", "text": "20 hours"}, {"id": "b", "text": "25 hours"}, {"id": "c", "text": "30 hours"}, {"id": "d", "text": "35 hours"}]}'::text,
      'pipes-and-cisterns'
    ),
    (
      'a2000000-0000-4000-8000-000000000010',
      'apt-tsd-train-platform',
      'Train Crossing Platform',
      'A 150 m long train running at 54 km/h crosses a 250 m platform. How many seconds does it take?',
      'medium',
      '{"category": "Quantitative Aptitude", "topic": "Time, Speed and Distance", "choices": [{"id": "a", "text": "22.5 s"}, {"id": "b", "text": "25.0 s"}, {"id": "c", "text": "26.67 s"}, {"id": "d", "text": "30.0 s"}]}'::text,
      'time-speed-and-distance'
    ),
    (
      'a2000000-0000-4000-8000-000000000011',
      'apt-number-series-next',
      'Second-Order Difference Series',
      'Find the next number in the series: 3, 8, 18, 33, 53, ?',
      'easy',
      '{"category": "Logical Reasoning", "topic": "Number Series", "choices": [{"id": "a", "text": "73"}, {"id": "b", "text": "78"}, {"id": "c", "text": "83"}, {"id": "d", "text": "88"}]}'::text,
      'number-series'
    ),
    (
      'a2000000-0000-4000-8000-000000000012',
      'apt-coding-decoding-shift',
      'Letter Shift Coding',
      'In a certain code, PILOT is written as QJMPU. How is SMART written in that code?',
      'easy',
      '{"category": "Logical Reasoning", "topic": "Coding and Decoding", "choices": [{"id": "a", "text": "TNBSU"}, {"id": "b", "text": "TNBRU"}, {"id": "c", "text": "SNBSU"}, {"id": "d", "text": "TMBSU"}]}'::text,
      'coding-and-decoding'
    ),
    (
      'a2000000-0000-4000-8000-000000000013',
      'apt-blood-relations-tree',
      'Family Tree Deduction',
      'Pointing to a photograph, Maya said, "He is the only son of my mother''s father." How is the man in the photograph related to Maya?',
      'easy',
      '{"category": "Logical Reasoning", "topic": "Blood Relations", "choices": [{"id": "a", "text": "Brother"}, {"id": "b", "text": "Father"}, {"id": "c", "text": "Maternal Uncle"}, {"id": "d", "text": "Cousin"}]}'::text,
      'blood-relations'
    ),
    (
      'a2000000-0000-4000-8000-000000000014',
      'apt-direction-sense-displacement',
      'Shortest Straight-Line Displacement',
      'Rohan walks 6 km North, turns right and walks 8 km East. How far is he from his starting point?',
      'easy',
      '{"category": "Logical Reasoning", "topic": "Direction Sense", "choices": [{"id": "a", "text": "10 km"}, {"id": "b", "text": "12 km"}, {"id": "c", "text": "14 km"}, {"id": "d", "text": "2 km"}]}'::text,
      'direction-sense'
    ),
    (
      'a2000000-0000-4000-8000-000000000015',
      'apt-seating-circular',
      'Circular Seating Facing Center',
      'Six friends P, Q, R, S, T, U sit around a circular table facing the center. P sits opposite S. Q is immediately to the right of P. T sits opposite Q. Who sits immediately to the left of S?',
      'medium',
      '{"category": "Logical Reasoning", "topic": "Seating Arrangement", "choices": [{"id": "a", "text": "P"}, {"id": "b", "text": "Q"}, {"id": "c", "text": "T"}, {"id": "d", "text": "R"}]}'::text,
      'seating-arrangement'
    ),
    (
      'a2000000-0000-4000-8000-000000000016',
      'apt-syllogisms-venn',
      'Categorical Syllogism Evaluation',
      'Statements: All compilers are programs. Some programs are fast. Conclusions: I. Some compilers are fast. II. At least some programs are compilers.',
      'medium',
      '{"category": "Logical Reasoning", "topic": "Syllogisms", "choices": [{"id": "a", "text": "Only conclusion I follows"}, {"id": "b", "text": "Only conclusion II follows"}, {"id": "c", "text": "Both I and II follow"}, {"id": "d", "text": "Neither I nor II follows"}]}'::text,
      'syllogisms'
    ),
    (
      'a2000000-0000-4000-8000-000000000017',
      'apt-puzzles-floor',
      'Ordered Floor Scheduling Puzzle',
      'Four interviews A, B, C, D are scheduled on Floors 1 to 4 (lowest 1 to highest 4). A is immediately below C. D is on Floor 4. B is not on Floor 1. Which floor is A on?',
      'hard',
      '{"category": "Logical Reasoning", "topic": "Puzzles", "choices": [{"id": "a", "text": "Floor 1"}, {"id": "b", "text": "Floor 2"}, {"id": "c", "text": "Floor 3"}, {"id": "d", "text": "Cannot be determined"}]}'::text,
      'puzzles'
    ),
    (
      'a2000000-0000-4000-8000-000000000018',
      'apt-rc-inference',
      'Reading Comprehension Inference',
      'Passage: "Automated unit tests catch regressions quickly, yet they cannot replace thoughtful architecture reviews because tests only verify behaviors the author anticipated." What does the passage imply?',
      'medium',
      '{"category": "Verbal Ability", "topic": "Reading Comprehension", "choices": [{"id": "a", "text": "Unit tests make architecture reviews unnecessary."}, {"id": "b", "text": "Architecture reviews address risks outside expected test cases."}, {"id": "c", "text": "Automated tests fail to detect regressions."}, {"id": "d", "text": "Authors should never write unit tests."}]}'::text,
      'reading-comprehension'
    ),
    (
      'a2000000-0000-4000-8000-000000000019',
      'apt-grammar-subject-verb',
      'Subject-Verb Agreement',
      'Choose the grammatically correct sentence:',
      'easy',
      '{"category": "Verbal Ability", "topic": "Grammar", "choices": [{"id": "a", "text": "Neither the manager nor the engineers was informed."}, {"id": "b", "text": "Neither the manager nor the engineers were informed."}, {"id": "c", "text": "Neither the manager or the engineers were informed."}, {"id": "d", "text": "Neither the manager nor the engineers is informed."}]}'::text,
      'grammar'
    ),
    (
      'a2000000-0000-4000-8000-000000000020',
      'apt-vocabulary-context',
      'Contextual Vocabulary',
      'Select the word closest in meaning to "PRAGMATIC" in: "The team chose a pragmatic architecture over an overly theoretical design."',
      'easy',
      '{"category": "Verbal Ability", "topic": "Vocabulary", "choices": [{"id": "a", "text": "Impractical"}, {"id": "b", "text": "Practical and realistic"}, {"id": "c", "text": "Rigid and inflexible"}, {"id": "d", "text": "Ambiguous"}]}'::text,
      'vocabulary'
    ),
    (
      'a2000000-0000-4000-8000-000000000021',
      'apt-sentence-correction-parallelism',
      'Parallel Structure Correction',
      'Which option correctly revises: "She enjoys writing clean code, to review pull requests, and mentoring interns."',
      'medium',
      '{"category": "Verbal Ability", "topic": "Sentence Correction", "choices": [{"id": "a", "text": "She enjoys writing clean code, reviewing pull requests, and mentoring interns."}, {"id": "b", "text": "She enjoys to write clean code, reviewing pull requests, and to mentor interns."}, {"id": "c", "text": "She enjoys writing clean code, review pull requests, and mentor interns."}, {"id": "d", "text": "She enjoys wrote clean code, reviewing pull requests, and mentoring interns."}]}'::text,
      'sentence-correction'
    ),
    (
      'a2000000-0000-4000-8000-000000000022',
      'apt-para-jumbles-order',
      'Coherent Paragraph Sequence',
      'Arrange P, Q, R, S into a coherent paragraph: P: Consequently, indexed queries complete in milliseconds. Q: Databases store millions of rows on disk. R: Without an index, every query would scan the entire table. S: A B+ Tree index organizes keys in a balanced search structure.',
      'medium',
      '{"category": "Verbal Ability", "topic": "Para Jumbles", "choices": [{"id": "a", "text": "Q R S P"}, {"id": "b", "text": "P Q R S"}, {"id": "c", "text": "S P Q R"}, {"id": "d", "text": "R Q P S"}]}'::text,
      'para-jumbles'
    )
) AS v(id, slug, title, prompt, difficulty, options, topic_slug)
JOIN public.roadmaps r ON r.slug = 'aptitude-preparation-roadmap'
JOIN public.roadmap_items ri ON ri.roadmap_id = r.id AND ri.slug = v.topic_slug
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.aptitude_answer_keys (question_id, correct_option_id, explanation)
SELECT q.id, v.correct_option_id, v.explanation
FROM (
  VALUES
    ('apt-number-system-unit-digit', 'c', '7^23 has cycle 4 (23 mod 4 = 3 → unit digit 3). 3^14 has cycle 4 (14 mod 4 = 2 → unit digit 9). Product 3 × 9 = 27 → unit digit is 7.'),
    ('apt-simplification-bodmas', 'b', '48 ÷ 6 × 2 = 8 × 2 = 16. Inside brackets: 15 - 9 = 6, multiplied by 4 gives 24. Total = 16 + 24 = 40.'),
    ('apt-percentages-successive', 'b', 'Net change = 20 - 20 + (20 × -20)/100 = -4%, meaning a 4% decrease.'),
    ('apt-ratio-combine', 'a', 'Make B equal to LCM(3,4) = 12: A:B = 8:12 and B:C = 12:15, so A:B:C = 8:12:15.'),
    ('apt-average-replacement', 'c', 'Total weight increase = 8 × 1.5 = 12 kg. New student weight = 52 + 12 = 64 kg.'),
    ('apt-profit-loss-markup', 'b', 'Let CP = 100. MP = 140. After 20% discount, SP = 140 × 0.8 = 112. Profit = 12%.'),
    ('apt-ci-si-difference', 'b', 'For 2 years, CI - SI = P × (R/100)^2 = 10000 × (10/100)^2 = 10000 × 0.01 = Rs. 100.'),
    ('apt-time-and-work-combined', 'b', 'Total work = LCM(12, 18) = 36 units. Rates: A=3, B=2, combined=5 units/day. Days = 36/5 = 7.2 days.'),
    ('apt-pipes-cisterns-leak', 'c', 'Net rate per hour = 1/10 - 1/15 = (3 - 2)/30 = 1/30. Tank fills in 30 hours.'),
    ('apt-tsd-train-platform', 'c', 'Speed = 54 × 5/18 = 15 m/s. Total distance = 150 + 250 = 400 m. Time = 400/15 = 26.67 s.'),
    ('apt-number-series-next', 'b', 'Differences are +5, +10, +15, +20, so the next difference is +25: 53 + 25 = 78.'),
    ('apt-coding-decoding-shift', 'a', 'Each letter shifts forward by +1 (S→T, M→N, A→B, R→S, T→U) → TNBSU.'),
    ('apt-blood-relations-tree', 'c', 'Mother''s father is Maya''s maternal grandfather; his only son is Maya''s mother''s brother, i.e., Maternal Uncle.'),
    ('apt-direction-sense-displacement', 'a', 'By Pythagoras theorem: sqrt(6^2 + 8^2) = sqrt(36 + 64) = sqrt(100) = 10 km.'),
    ('apt-seating-circular', 'c', 'Facing center: Q is right of P (counter-clockwise). S is opposite P, and T is opposite Q, placing T immediately to the left of S.'),
    ('apt-syllogisms-venn', 'b', 'All compilers are programs guarantees at least some programs are compilers (II). Fast programs need not overlap compilers (I does not necessarily follow).'),
    ('apt-puzzles-floor', 'a', 'D=4. Since A is immediately below C, (A,C) can be (1,2) or (2,3). If (A,C)=(2,3), B must be on Floor 1, which violates "B is not on Floor 1". Thus A=1, C=2, B=3, D=4.'),
    ('apt-rc-inference', 'b', 'Because tests only check anticipated behaviors, architecture reviews are needed to cover broader structural risks beyond those test cases.'),
    ('apt-grammar-subject-verb', 'b', 'With "neither...nor", the verb agrees with the nearer subject ("engineers", plural), requiring "were".'),
    ('apt-vocabulary-context', 'b', 'Pragmatic means dealing with things sensibly and realistically in a practical way.'),
    ('apt-sentence-correction-parallelism', 'a', 'All three gerund phrases ("writing...", "reviewing...", "mentoring...") match in grammatical form.'),
    ('apt-para-jumbles-order', 'a', 'Q introduces the problem scale, R states the consequence without indexing, S introduces B+ Tree indexing, and P concludes with "Consequently...".')
) AS v(slug, correct_option_id, explanation)
JOIN public.questions q ON q.slug = v.slug
ON CONFLICT (question_id) DO NOTHING;

-- 8. Seed Published Technical Conceptual Questions (linked to roadmap_item_id) + Protected Reference Answers
INSERT INTO public.questions (
  id, slug, title, prompt, domain, difficulty, options, is_published, roadmap_item_id, canonical_skill_id
)
SELECT
  v.id::uuid,
  v.slug,
  v.title,
  v.prompt,
  'technical',
  v.difficulty,
  v.options::jsonb,
  true,
  ri.id,
  ri.canonical_skill_id
FROM (
  VALUES
    (
      'b2000000-0000-4000-8000-000000000001',
      'tech-pass-by-value-vs-ref',
      'Pass by Value vs Pass by Reference',
      'Compare pass-by-value and pass-by-reference across stack memory, side effects, and performance when passing large structs or objects.',
      'easy',
      '{"category_group": "Programming Fundamentals", "topic": "Functions", "question_type": "Conceptual", "estimated_minutes": 8, "concepts": ["Call Stack", "Pointers", "References"]}'::text,
      'functions'
    ),
    (
      'b2000000-0000-4000-8000-000000000002',
      'tech-recursion-vs-iteration',
      'Recursion Call Stack vs Iteration',
      'When is recursion cleaner than iteration, and what memory risks arise when recursion depth scales with input size?',
      'medium',
      '{"category_group": "Programming Fundamentals", "topic": "Recursion", "question_type": "Conceptual", "estimated_minutes": 10, "concepts": ["Base Case", "Stack Overflow", "Tail Recursion"]}'::text,
      'recursion'
    ),
    (
      'b2000000-0000-4000-8000-000000000003',
      'tech-oop-polymorphism-vtable',
      'Compile-Time vs Runtime Polymorphism',
      'Explain how method overloading differs from method overriding and how runtime polymorphism dispatches virtual method calls.',
      'medium',
      '{"category_group": "Object-Oriented Programming", "topic": "Polymorphism", "question_type": "Conceptual", "estimated_minutes": 10, "concepts": ["Overloading", "Overriding", "Dynamic Dispatch"]}'::text,
      'polymorphism'
    ),
    (
      'b2000000-0000-4000-8000-000000000004',
      'tech-oop-composition-vs-inheritance',
      'Inheritance vs Composition & Abstract Contracts',
      'Why do modern OOP designs favor composition and interfaces over deep inheritance hierarchies?',
      'medium',
      '{"category_group": "Object-Oriented Programming", "topic": "Inheritance", "question_type": "Conceptual", "estimated_minutes": 10, "concepts": ["IS-A vs HAS-A", "Diamond Problem", "Coupling"]}'::text,
      'inheritance'
    ),
    (
      'b2000000-0000-4000-8000-000000000005',
      'tech-dsa-array-vs-linked-list',
      'Arrays vs Linked Lists Trade-offs',
      'Compare dynamic arrays and linked lists in terms of random access, insertion cost, memory overhead, and CPU cache locality.',
      'easy',
      '{"category_group": "Data Structures and Algorithms", "topic": "Linked Lists", "question_type": "Conceptual", "estimated_minutes": 8, "concepts": ["Cache Locality", "Amortized Resize", "Pointers"]}'::text,
      'linked-lists'
    ),
    (
      'b2000000-0000-4000-8000-000000000006',
      'tech-dsa-bst-vs-heap',
      'Binary Search Tree vs Binary Heap',
      'When would you choose a balanced Binary Search Tree over a Binary Heap (Priority Queue)?',
      'medium',
      '{"category_group": "Data Structures and Algorithms", "topic": "Trees", "question_type": "Conceptual", "estimated_minutes": 10, "concepts": ["BST", "Heap", "Inorder Traversal"]}'::text,
      'trees'
    ),
    (
      'b2000000-0000-4000-8000-000000000007',
      'tech-dsa-bfs-vs-dfs',
      'BFS vs DFS and Shortest Path Selection',
      'Contrast BFS and DFS traversal behaviors, space complexity, and when Dijkstra is required instead of BFS.',
      'medium',
      '{"category_group": "Data Structures and Algorithms", "topic": "Graphs", "question_type": "Conceptual", "estimated_minutes": 12, "concepts": ["BFS", "DFS", "Dijkstra"]}'::text,
      'graphs'
    ),
    (
      'b2000000-0000-4000-8000-000000000008',
      'tech-dsa-dp-memo-vs-tab',
      'Memoization vs Tabulation in Dynamic Programming',
      'Explain the two prerequisites for Dynamic Programming and compare top-down memoization with bottom-up tabulation.',
      'hard',
      '{"category_group": "Data Structures and Algorithms", "topic": "Dynamic Programming", "question_type": "Conceptual", "estimated_minutes": 12, "concepts": ["Optimal Substructure", "Overlapping Subproblems", "Space Optimization"]}'::text,
      'dynamic-programming'
    ),
    (
      'b2000000-0000-4000-8000-000000000009',
      'tech-dbms-normalization-3nf-bcnf',
      'Database Normalization: 3NF vs BCNF',
      'Why do we normalize relational tables, and what specific anomaly does BCNF resolve beyond 3NF?',
      'medium',
      '{"category_group": "Database Management Systems", "topic": "Normalization", "question_type": "Conceptual", "estimated_minutes": 10, "concepts": ["Functional Dependency", "Candidate Key", "Anomalies"]}'::text,
      'normalization'
    ),
    (
      'b2000000-0000-4000-8000-000000000010',
      'tech-sql-left-join-filter',
      'SQL LEFT JOIN Filtering Semantics',
      'Explain the difference between filtering a right-hand table in the ON clause versus the WHERE clause of a LEFT JOIN.',
      'medium',
      '{"category_group": "Database Management Systems", "topic": "Joins", "question_type": "SQL & Querying", "estimated_minutes": 10, "concepts": ["LEFT JOIN", "NULL Semantics", "Query Execution Order"]}'::text,
      'joins'
    ),
    (
      'b2000000-0000-4000-8000-000000000011',
      'tech-dbms-acid-isolation',
      'ACID Properties and Isolation Levels',
      'Define the four ACID properties and explain how Read Committed differs from Serializable isolation.',
      'medium',
      '{"category_group": "Database Management Systems", "topic": "Transactions", "question_type": "Conceptual", "estimated_minutes": 12, "concepts": ["ACID", "Phantom Read", "WAL"]}'::text,
      'transactions'
    ),
    (
      'b2000000-0000-4000-8000-000000000012',
      'tech-dbms-btree-indexing',
      'B+ Tree Indexing & Composite Key Order',
      'Why do relational databases use B+ Trees for indexes, and why does column order matter in a composite index?',
      'medium',
      '{"category_group": "Database Management Systems", "topic": "Indexing", "question_type": "Conceptual", "estimated_minutes": 12, "concepts": ["B+ Tree", "Leftmost Prefix", "Write Amplification"]}'::text,
      'indexing'
    ),
    (
      'b2000000-0000-4000-8000-000000000013',
      'tech-os-process-vs-thread',
      'Process vs Thread & Context Switching',
      'What resources are isolated per process versus shared among threads in the same process, and why is thread context switching cheaper?',
      'easy',
      '{"category_group": "Operating Systems", "topic": "Processes and Threads", "question_type": "Conceptual", "estimated_minutes": 8, "concepts": ["Address Space", "PCB", "TCB"]}'::text,
      'processes-and-threads'
    ),
    (
      'b2000000-0000-4000-8000-000000000014',
      'tech-os-deadlock-coffman',
      'Deadlock Coffman Conditions & Prevention',
      'State the four Coffman conditions for deadlock and describe a practical strategy to prevent deadlocks in production code.',
      'medium',
      '{"category_group": "Operating Systems", "topic": "Deadlocks", "question_type": "Conceptual", "estimated_minutes": 10, "concepts": ["Coffman Conditions", "Lock Ordering", "Banker Algorithm"]}'::text,
      'deadlocks'
    ),
    (
      'b2000000-0000-4000-8000-000000000015',
      'tech-os-virtual-memory-paging',
      'Virtual Memory, Paging, and TLB',
      'Trace how a CPU translates a virtual address using the TLB and page table, and explain what happens on a page fault.',
      'hard',
      '{"category_group": "Operating Systems", "topic": "Memory Management", "question_type": "Conceptual", "estimated_minutes": 12, "concepts": ["Paging", "TLB", "Page Fault"]}'::text,
      'memory-management'
    ),
    (
      'b2000000-0000-4000-8000-000000000016',
      'tech-cn-tcp-vs-udp',
      'TCP 3-Way Handshake vs UDP',
      'Walk through the TCP 3-way handshake and explain when UDP is preferred over TCP despite lacking reliability guarantees.',
      'medium',
      '{"category_group": "Computer Networks", "topic": "TCP/IP", "question_type": "Conceptual", "estimated_minutes": 10, "concepts": ["SYN-ACK", "Congestion Control", "UDP"]}'::text,
      'tcp-ip'
    ),
    (
      'b2000000-0000-4000-8000-000000000017',
      'tech-cn-https-tls',
      'How HTTPS Secures Web Traffic',
      'Explain how TLS protects confidentiality and integrity over HTTP using both asymmetric and symmetric cryptography.',
      'medium',
      '{"category_group": "Computer Networks", "topic": "HTTP and HTTPS", "question_type": "Conceptual", "estimated_minutes": 10, "concepts": ["TLS Handshake", "Certificates", "Session Key"]}'::text,
      'http-and-https'
    ),
    (
      'b2000000-0000-4000-8000-000000000018',
      'tech-cn-dns-resolution',
      'End-to-End DNS Resolution Flow',
      'Describe what happens during DNS resolution when a user enters a domain name in the browser for the first time.',
      'easy',
      '{"category_group": "Computer Networks", "topic": "DNS", "question_type": "Conceptual", "estimated_minutes": 8, "concepts": ["Recursive Resolver", "Root/TLD", "TTL"]}'::text,
      'dns'
    )
) AS v(id, slug, title, prompt, difficulty, options, topic_slug)
JOIN public.roadmaps r ON r.slug = 'technical-preparation-roadmap'
JOIN public.roadmap_items ri ON ri.roadmap_id = r.id AND ri.slug = v.topic_slug
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.interview_reference_answers (question_id, reference_answer, key_points)
SELECT q.id, v.reference_answer, v.key_points::jsonb
FROM (
  VALUES
    (
      'tech-pass-by-value-vs-ref',
      'Pass-by-value copies the argument into the callee stack frame, isolating caller variables from mutations while incurring copy overhead for large structs. Pass-by-reference passes an alias/address to the original variable, avoiding large copies and allowing direct mutation (or read-only efficiency with const reference in C++).',
      '["Copy semantics vs alias/address semantics","const reference avoids copy without mutation risk","Java/Python/JS pass object references by value"]'::text
    ),
    (
      'tech-recursion-vs-iteration',
      'Recursion expresses divide-and-conquer, tree, and backtracking logic cleanly because the call stack preserves state per branch. Iteration uses explicit loops and O(1) auxiliary space when state fits in variables, avoiding O(depth) stack overflow risks.',
      '["Base case and convergence guarantee","O(depth) call stack space","Memoization eliminates redundant subproblem calls"]'::text
    ),
    (
      'tech-oop-polymorphism-vtable',
      'Method overloading resolves at compile time based on static parameter signatures. Method overriding resolves at runtime using dynamic dispatch (vtable pointer on the object instance in C++ / virtual method table in JVM) so the concrete subclass implementation runs.',
      '["Compile-time signature resolution vs runtime vtable dispatch","Virtual destructors prevent resource leaks in C++ base pointers"]'::text
    ),
    (
      'tech-oop-composition-vs-inheritance',
      'Deep inheritance tightly couples subclasses to parent implementation details (fragile base class) and can cause multiple-inheritance ambiguity. Composition delegates behavior to injected interfaces, making components easier to swap, test, and evolve.',
      '["IS-A vs HAS-A","Reduced coupling and easier unit mocking","Avoids diamond ambiguity"]'::text
    ),
    (
      'tech-dsa-array-vs-linked-list',
      'Dynamic arrays store elements contiguously, giving O(1) indexing and high CPU cache hit rates, at the cost of O(n) middle shifts and occasional resize copies. Linked lists support O(1) splice given a node pointer but suffer O(n) lookup, extra pointer memory, and poor cache locality.',
      '["Contiguous memory & cache locality","O(1) indexing vs O(n) traversal","Pointer memory overhead"]'::text
    ),
    (
      'tech-dsa-bst-vs-heap',
      'Choose a balanced BST when you need sorted order iteration, range queries, predecessor/successor lookup, or arbitrary key deletion in O(log n). Choose a Binary Heap when you only need fast O(1) access to the min/max element and O(log n) push/pop with compact array storage.',
      '["BST supports full sorted order & range queries","Heap optimizes min/max extraction only"]'::text
    ),
    (
      'tech-dsa-bfs-vs-dfs',
      'BFS explores level-by-level using a queue and guarantees shortest path in unweighted graphs; space is O(width). DFS explores deeply via stack/recursion, fitting cycle detection and topological sorting; space is O(depth). Weighted graphs require Dijkstra (non-negative weights) instead of plain BFS.',
      '["Queue (BFS) vs Stack (DFS)","Unweighted shortest path vs weighted Dijkstra"]'::text
    ),
    (
      'tech-dsa-dp-memo-vs-tab',
      'DP applies when problems exhibit optimal substructure and overlapping subproblems. Top-down memoization writes the natural recursion and caches results lazily; bottom-up tabulation fills states iteratively in topological order, eliminating recursion stack overhead and enabling rolling-row space optimization.',
      '["Optimal substructure + overlapping subproblems","Lazy recursion + cache vs iterative table","Rolling array space reduction"]'::text
    ),
    (
      'tech-dbms-normalization-3nf-bcnf',
      'Normalization minimizes redundant data and prevents insert, update, and delete anomalies. 3NF allows non-prime attributes to depend only on candidate keys (or be part of one). BCNF tightens this so every determinant X in a non-trivial dependency X -> Y must be a superkey, removing anomalies when multiple overlapping composite candidate keys exist.',
      '["Eliminates insert/update/delete anomalies","3NF permits prime-attribute right-hand side exceptions; BCNF requires superkey determinants"]'::text
    ),
    (
      'tech-sql-left-join-filter',
      'Predicates in the ON clause determine which right-table rows match while preserving unmatched left-table rows with NULLs. Predicates on right-table columns placed in WHERE run after the join and discard NULL-padded rows, silently converting the LEFT JOIN into an INNER JOIN.',
      '["ON filters during join matching","WHERE filters after join and drops NULL rows"]'::text
    ),
    (
      'tech-dbms-acid-isolation',
      'ACID guarantees Atomicity (all-or-nothing), Consistency (valid state transitions), Isolation (concurrent execution equivalence), and Durability (persisted after commit). Read Committed prevents dirty reads but allows non-repeatable and phantom reads; Serializable prevents all three anomalies.',
      '["Atomicity, Consistency, Isolation, Durability","Dirty, non-repeatable, and phantom reads"]'::text
    ),
    (
      'tech-dbms-btree-indexing',
      'B+ Trees have high fan-out (shallow height = fewer disk seeks) and link leaf nodes sequentially for fast range scans. In a composite index (a, b, c), entries are sorted primarily by a, then b, then c — so queries must constrain a leftmost prefix to use the index efficiently.',
      '["High fan-out minimizes disk I/O","Linked leaf nodes support range scans","Leftmost prefix rule on composite keys"]'::text
    ),
    (
      'tech-os-process-vs-thread',
      'Processes have isolated virtual address spaces and kernel resources, requiring heavier context switches (including TLB/page-table switches). Threads within one process share code, heap, and open files while maintaining separate stacks and registers, making thread switching faster.',
      '["Virtual address space isolation vs shared heap","TLB/memory-map overhead on process switch"]'::text
    ),
    (
      'tech-os-deadlock-coffman',
      'Deadlock requires Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait simultaneously. A practical prevention technique in application code is enforcing a strict global ordering on lock acquisition so circular wait cycles cannot form.',
      '["Mutual exclusion, Hold & wait, No preemption, Circular wait","Global lock ordering breaks circular wait"]'::text
    ),
    (
      'tech-os-virtual-memory-paging',
      'The MMU checks the TLB first for the virtual page number; on a TLB miss, it walks the page table. If the page is not marked present in RAM, a page fault trap occurs, prompting the OS to load the page from backing store, update the page table, and restart the instruction.',
      '["TLB hit vs page table walk","Page fault traps to OS kernel to load frame"]'::text
    ),
    (
      'tech-cn-tcp-vs-udp',
      'TCP establishes a connection via SYN, SYN-ACK, ACK to synchronize initial sequence numbers and guarantees ordered, reliable delivery with congestion control. UDP skips handshake and retransmission overhead, making it better for latency-sensitive traffic like DNS, VoIP, or real-time video.',
      '["SYN -> SYN-ACK -> ACK","Latency-sensitive traffic favors UDP"]'::text
    ),
    (
      'tech-cn-https-tls',
      'During the TLS handshake, the client verifies the server X.509 certificate and uses asymmetric cryptography (e.g., ECDHE) to securely derive a shared symmetric session key. Bulk HTTP payloads are then encrypted and authenticated quickly with that symmetric key.',
      '["Certificate verification","Asymmetric key agreement for symmetric session key"]'::text
    ),
    (
      'tech-cn-dns-resolution',
      'The client checks browser/OS caches, then queries a recursive DNS resolver. On cache miss, the resolver queries a Root nameserver, receives a TLD referral (.com), queries the TLD for the authoritative nameserver, fetches the A/AAAA IP record, and caches it up to its TTL.',
      '["Cache check -> Recursive Resolver -> Root -> TLD -> Authoritative","TTL controls caching duration"]'::text
    )
) AS v(slug, reference_answer, key_points)
JOIN public.questions q ON q.slug = v.slug
ON CONFLICT (question_id) DO NOTHING;

-- 9. Seed Published Coding Practice Questions (for integrated Coding + Company Applications practice)
INSERT INTO public.questions (
  id, slug, title, prompt, domain, difficulty, options, is_published, canonical_skill_id
)
SELECT
  v.id::uuid,
  v.slug,
  v.title,
  v.prompt,
  'coding',
  v.difficulty,
  v.options::jsonb,
  true,
  cs.id
FROM (
  VALUES
    (
      'c2000000-0000-4000-8000-000000000001',
      'two-sum',
      'Two Sum',
      'Given an array of integers nums and an integer target, return the indices of the two numbers such that they add up to target.',
      'easy',
      '{"topic_tags": ["Arrays", "Hashing", "C++", "DSA"], "constraints": ["2 <= nums.length <= 10^4", "-10^9 <= nums[i] <= 10^9"], "examples": [{"input": "nums = [2,7,11,15], target = 9", "output": "[0, 1]", "explanation": "nums[0] + nums[1] == 9."}]}'::text,
      'arrays'
    ),
    (
      'c2000000-0000-4000-8000-000000000002',
      'valid-anagram',
      'Valid Anagram',
      'Given two strings s and t, return true if t is an anagram of s, and false otherwise.',
      'easy',
      '{"topic_tags": ["Strings", "Hashing", "DSA"], "constraints": ["1 <= s.length, t.length <= 5 * 10^4"], "examples": [{"input": "s = \"anagram\", t = \"nagaram\"", "output": "true"}]}'::text,
      'strings'
    ),
    (
      'c2000000-0000-4000-8000-000000000003',
      'reverse-linked-list',
      'Reverse Linked List',
      'Given the head of a singly linked list, reverse the list in-place and return the reversed head.',
      'easy',
      '{"topic_tags": ["Linked Lists", "Pointers", "C++", "DSA"], "constraints": ["0 <= Number of nodes <= 5000"], "examples": [{"input": "head = [1,2,3,4,5]", "output": "[5,4,3,2,1]"}]}'::text,
      'linked-lists'
    ),
    (
      'c2000000-0000-4000-8000-000000000004',
      'valid-parentheses',
      'Valid Parentheses',
      'Given a string containing just the characters (, ), {, }, [ and ], determine if the input string has properly nested brackets.',
      'easy',
      '{"topic_tags": ["Stacks and Queues", "Strings", "DSA"], "constraints": ["1 <= s.length <= 10^4"], "examples": [{"input": "s = \"()[]{}\"", "output": "true"}]}'::text,
      'stacks-queues'
    ),
    (
      'c2000000-0000-4000-8000-000000000005',
      'binary-tree-level-order',
      'Binary Tree Level Order Traversal',
      'Given the root of a binary tree, return the level order traversal of its nodes'' values (from left to right, level by level).',
      'medium',
      '{"topic_tags": ["Trees", "BFS", "Stacks and Queues", "DSA"], "constraints": ["0 <= Number of nodes <= 2000"], "examples": [{"input": "root = [3,9,20,null,null,15,7]", "output": "[[3],[9,20],[15,7]]"}]}'::text,
      'trees'
    ),
    (
      'c2000000-0000-4000-8000-000000000006',
      'climbing-stairs-dp',
      'Climbing Stairs',
      'You are climbing a staircase that takes n steps to reach the top. Each time you can climb 1 or 2 steps. In how many distinct ways can you climb to the top?',
      'easy',
      '{"topic_tags": ["Dynamic Programming", "Recursion", "DSA"], "constraints": ["1 <= n <= 45"], "examples": [{"input": "n = 3", "output": "3"}]}'::text,
      'dynamic-programming'
    )
) AS v(id, slug, title, prompt, difficulty, options, skill_slug)
LEFT JOIN public.canonical_skills cs ON cs.slug = v.skill_slug
ON CONFLICT (slug) DO NOTHING;

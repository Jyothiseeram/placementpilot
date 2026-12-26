/**
 * Curated external educational resources, formula cheat sheets, and concept
 * checklists for the 22 Aptitude Preparation Roadmap topics.
 *
 * PlacementPilot organizes the preparation workflow; concept videos, articles,
 * and supplemental drills link out to established third-party platforms via
 * verified topic-specific URLs (`target="_blank" rel="noopener noreferrer"`).
 */

export const APTITUDE_MODULES = [
  {
    key: "Quantitative Aptitude",
    number: 1,
    title: "Module 1 — Quantitative Aptitude",
    description:
      "Master core arithmetic speed, ratio reasoning, commercial math, and rate-work models tested across online assessments.",
    topicCount: 10,
  },
  {
    key: "Logical Reasoning",
    number: 2,
    title: "Module 2 — Logical Reasoning",
    description:
      "Build systematic pattern recognition, family/direction diagramming, circular seating accuracy, and deductive logic.",
    topicCount: 7,
  },
  {
    key: "Verbal Ability",
    number: 3,
    title: "Module 3 — Verbal Ability",
    description:
      "Sharpen reading inference speed, vocabulary precision, grammatical error detection, and coherent paragraph sequencing.",
    topicCount: 5,
  },
];

export const APTITUDE_RESOURCE_GROUPS = [
  {
    id: "video",
    label: "Video Tutorials",
    badge: "Video Lesson",
    description: "Topic-specific video walkthroughs and shortcut demonstrations.",
  },
  {
    id: "conceptual",
    label: "Conceptual Learning",
    badge: "Concept Guide",
    description: "Structured theory notes, definitions, and worked explanations.",
  },
  {
    id: "practice",
    label: "Practice Resources",
    badge: "Practice Bank",
    description: "Topic-wise external problem sets for extra drill after studying.",
  },
  {
    id: "reference",
    label: "Additional References",
    badge: "Formulas & Solved Examples",
    description: "Solved examples, quick formulas, and exam-day shortcuts.",
  },
];

export const APTITUDE_TOPIC_CURRICULUM = {
  "number-system": {
    checklistItems: [
      { id: "ns-types", label: "Review number types (natural, integer, prime, co-prime)" },
      { id: "ns-div", label: "Practice divisibility rules for 2 through 11" },
      { id: "ns-rem", label: "Learn unit-digit cyclicity and modular remainder shortcuts" },
    ],
    formulasAndShortcuts: [
      {
        label: "Divisibility by 3, 9, and 11",
        expression: "Sum of digits divisible by 3 or 9; |OddSum − EvenSum| ∈ {0, 11k} for 11",
        tip: "Always check divisibility of factors first when tackling 6, 12, 18, or 88.",
      },
      {
        label: "Unit Digit Cyclicity",
        expression: "Digits 2, 3, 7, 8 repeat every 4 powers; digits 4, 9 repeat every 2 powers",
        tip: "When remainder mod 4 is 0, raise the base unit digit to the 4th power.",
      },
      {
        label: "Total Factors of N = p^a × q^b",
        expression: "(a + 1) × (b + 1)",
        tip: "Perfect squares always have an odd count of total factors.",
      },
    ],
    resources: [
      {
        id: "ns-vid-1",
        category: "video",
        level: "Beginner",
        title: "Problems on Numbers — Shortcuts & Placement Tricks",
        platform: "YouTube · CareerRide",
        description: "Focused placement tutorial covering divisibility tests, unit digits, and remainders.",
        url: "https://www.youtube.com/watch?v=vsBpWgNYjtQ",
      },
      {
        id: "ns-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Number System Notes & Classification",
        platform: "GeeksforGeeks",
        description: "Structured explanation of number properties, prime tests, and divisibility rules.",
        url: "https://www.geeksforgeeks.org/aptitude/numbers-in-aptitude/",
      },
      {
        id: "ns-prac-1",
        category: "practice",
        level: "Practice",
        title: "Problems on Numbers — Topic Practice",
        platform: "IndiaBIX",
        description: "Curated multiple-choice problems with step-by-step worked solutions.",
        url: "https://www.indiabix.com/aptitude/numbers/",
      },
      {
        id: "ns-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Number System Formulas, Solved Q&A & Shortcuts",
        platform: "PrepInsta",
        description: "Quick placement cheat sheet covering remainders, factor counts, and solved questions.",
        url: "https://prepinsta.com/number-system/",
      },
    ],
  },

  simplification: {
    checklistItems: [
      { id: "simp-bodmas", label: "Drill strict left-to-right BODMAS/VBODMAS order" },
      { id: "simp-id", label: "Memorize key square/cube algebraic identities" },
      { id: "simp-surds", label: "Revise surds, rationalizing denominators, and exponent laws" },
    ],
    formulasAndShortcuts: [
      {
        label: "Difference of Squares & Cubes",
        expression: "a² − b² = (a − b)(a + b);  a³ ± b³ = (a ± b)(a² ∓ ab + b²)",
        tip: "Spot common numerators matching denominator patterns before multiplying out.",
      },
      {
        label: "Surds & Exponent Laws",
        expression: "a^m × a^n = a^(m+n),  (a^m)^n = a^(mn),  a^(-n) = 1 / a^n",
        tip: "Rewrite bases to smallest prime factors (2, 3, 5) to equate exponents quickly.",
      },
    ],
    resources: [
      {
        id: "simp-vid-1",
        category: "video",
        level: "Beginner",
        title: "Simplification — Speed Tricks for Placement Tests",
        platform: "YouTube · CareerRide",
        description: "Practical shortcuts for rapid BODMAS, fraction, and decimal simplification.",
        url: "https://www.youtube.com/watch?v=ZuMJFleXmiw",
      },
      {
        id: "simp-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Simplification & Approximation Concepts",
        platform: "GeeksforGeeks",
        description: "Clear guide to VBODMAS rules, approximation precision, and common calculation traps.",
        url: "https://www.geeksforgeeks.org/aptitude/simplification-and-approximation/",
      },
      {
        id: "simp-prac-1",
        category: "practice",
        level: "Practice",
        title: "Simplification Practice Exercises",
        platform: "IndiaBIX",
        description: "Topic-wise MCQ sets focusing on surds, indices, and nested fractions.",
        url: "https://www.indiabix.com/aptitude/simplification/",
      },
      {
        id: "simp-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Simplification Identities & Solved Questions",
        platform: "GeeksforGeeks",
        description: "Solved reference set highlighting identity-based elimination shortcuts.",
        url: "https://www.geeksforgeeks.org/aptitude/simplification-and-approximation-solved-questions-and-answers/",
      },
    ],
  },

  "hcf-and-lcm": {
    checklistItems: [
      { id: "hl-prime", label: "Review prime factorization & Euclid division method" },
      { id: "hl-frac", label: "Practice HCF & LCM of fractions without decimal conversion" },
      { id: "hl-rem", label: "Master constant-remainder and common-difference word problems" },
    ],
    formulasAndShortcuts: [
      {
        label: "Two-Number Product Identity",
        expression: "HCF(a, b) × LCM(a, b) = a × b",
        tip: "Holds strictly for two positive integers, not three numbers directly.",
      },
      {
        label: "Fractions Rule",
        expression: "HCF = HCF(Num) / LCM(Den);  LCM = LCM(Num) / HCF(Den)",
        tip: "Always reduce each fraction to lowest terms before applying the formula.",
      },
      {
        label: "Cyclic Events & Bells",
        expression: "Next simultaneous occurrence = LCM(t1, t2, ..., tk)",
        tip: "Remember to subtract/add initial tick depending on whether t=0 is counted.",
      },
    ],
    resources: [
      {
        id: "hl-vid-1",
        category: "video",
        level: "Beginner",
        title: "HCF and LCM — Placement Shortcuts & Solved Cases",
        platform: "YouTube · CareerRide",
        description: "Covers fraction HCF/LCM, bells, remainder cases, and fast ratio splits.",
        url: "https://www.youtube.com/watch?v=xyyejJYeILM",
      },
      {
        id: "hl-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "HCF and LCM Concepts & Remainder Rules",
        platform: "GeeksforGeeks",
        description: "Conceptual overview with Euclid division and word-problem templates.",
        url: "https://www.geeksforgeeks.org/aptitude/hcf-and-lcm-aptitude-questions/",
      },
      {
        id: "hl-prac-1",
        category: "practice",
        level: "Practice",
        title: "Problems on H.C.F and L.C.M",
        platform: "IndiaBIX",
        description: "Placement-oriented practice set with concise worked explanations.",
        url: "https://www.indiabix.com/aptitude/problems-on-hcf-and-lcm/",
      },
      {
        id: "hl-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "LCM and HCF Quick Formulas & Exam Notes",
        platform: "PrepInsta",
        description: "Concise formula reference covering remainders and factor ratios.",
        url: "https://prepinsta.com/lcm-and-hcf/",
      },
    ],
  },

  percentages: {
    checklistItems: [
      { id: "pct-frac", label: "Memorize fraction equivalents from 1/2 down to 1/16" },
      { id: "pct-succ", label: "Apply successive percentage change formula accurately" },
      { id: "pct-base", label: "Distinguish percentage comparison bases (more vs less than)" },
    ],
    formulasAndShortcuts: [
      {
        label: "Successive Percentage Change",
        expression: "Net % Change = a + b + (a × b) / 100",
        tip: "Use negative sign for decreases (e.g., +20% and −20% yields −4%).",
      },
      {
        label: "Inverse Base Shift (Price × Consumption)",
        expression: "If A is x% more than B, B is [x / (100 + x)] × 100% less than A",
        tip: "Using fractions (1/4 increase -> 1/5 decrease) avoids decimal division completely.",
      },
    ],
    resources: [
      {
        id: "pct-vid-1",
        category: "video",
        level: "Beginner",
        title: "Percentage — Fraction Method & Placement Shortcuts",
        platform: "YouTube · CareerRide",
        description: "Demonstrates fraction conversion, election problems, and successive change.",
        url: "https://www.youtube.com/watch?v=RWdNhJWwzSs",
      },
      {
        id: "pct-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Percentages Theory & Placement Patterns",
        platform: "GeeksforGeeks",
        description: "Explains base shifts, population depreciation, and successive discounts.",
        url: "https://www.geeksforgeeks.org/aptitude/percentage-aptitude-questions/",
      },
      {
        id: "pct-prac-1",
        category: "practice",
        level: "Practice",
        title: "Percentage Problems & Worked Solutions",
        platform: "IndiaBIX",
        description: "Interactive question set across marks, salaries, and expenditure shifts.",
        url: "https://www.indiabix.com/aptitude/percentage/",
      },
      {
        id: "pct-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Percentage Conversion Table & Cheat Sheet",
        platform: "PrepInsta",
        description: "Quick lookup table of fraction percentages and solved OA problems.",
        url: "https://prepinsta.com/percentages/",
      },
    ],
  },

  "ratio-and-proportion": {
    checklistItems: [
      { id: "rat-merge", label: "Merge 3- and 4-term ratios via common-term LCM scaling" },
      { id: "rat-prop", label: "Compute mean, third, and fourth proportionals accurately" },
      { id: "rat-part", label: "Solve partnership & coin/denomination split word problems" },
    ],
    formulasAndShortcuts: [
      {
        label: "Mean, Third & Fourth Proportionals",
        expression: "Mean(a,b) = √(ab);  Third(a,b) = b²/a;  Fourth(a,b,c) = (b×c)/a",
        tip: "Verify whether the prompt asks for mean or third proportional before solving.",
      },
      {
        label: "Partnership Profit Split",
        expression: "Profit_1 : Profit_2 = (Capital_1 × Time_1) : (Capital_2 × Time_2)",
        tip: "Express all durations consistently in months.",
      },
    ],
    resources: [
      {
        id: "rat-vid-1",
        category: "video",
        level: "Beginner",
        title: "Ratio and Proportion — Core Placement Tricks",
        platform: "YouTube · CareerRide",
        description: "Covers merging ratios, partnerships, and coin distribution problems.",
        url: "https://www.youtube.com/watch?v=jfoJBivWlnQ",
      },
      {
        id: "rat-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Ratio, Proportion & Variation Guide",
        platform: "GeeksforGeeks",
        description: "Covers componendo-dividendo, duplicate ratios, and mixture proportions.",
        url: "https://www.geeksforgeeks.org/aptitude/ratio-and-proportion-aptitude-questions/",
      },
      {
        id: "rat-prac-1",
        category: "practice",
        level: "Practice",
        title: "Ratio and Proportion Practice Questions",
        platform: "IndiaBIX",
        description: "Graded multiple-choice drills for campus placement assessments.",
        url: "https://www.indiabix.com/aptitude/ratio-and-proportion/",
      },
      {
        id: "rat-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Ratio & Partnership Solved Notes",
        platform: "PrepInsta",
        description: "Concise properties of proportion alongside placement-frequency examples.",
        url: "https://prepinsta.com/ratio-and-proportion/",
      },
    ],
  },

  average: {
    checklistItems: [
      { id: "avg-dev", label: "Practice assumed-mean deviation to avoid large sums" },
      { id: "avg-rep", label: "Use the direct replacement formula for group changes" },
      { id: "avg-wt", label: "Apply weighted averages and cricket/innings shift formulas" },
    ],
    formulasAndShortcuts: [
      {
        label: "Replacement Member Value",
        expression: "New Member = Old Member + (Change in Average × Total Count)",
        tip: "Saves multiplying large totals twice; watch the sign of average decrease.",
      },
      {
        label: "Consecutive Arithmetic Progression Average",
        expression: "Average = (First Term + Last Term) / 2 = Middle Term",
        tip: "Works for any consecutive integers, odds, evens, or multiples of k.",
      },
    ],
    resources: [
      {
        id: "avg-vid-1",
        category: "video",
        level: "Beginner",
        title: "Averages — Fast Deviation & Replacement Tricks",
        platform: "YouTube · CareerRide",
        description: "Walks through inclusion/exclusion, consecutive terms, and batting averages.",
        url: "https://www.youtube.com/watch?v=rhSxQ4ieAYc",
      },
      {
        id: "avg-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Average Formulas & Weighted Average Method",
        platform: "GeeksforGeeks",
        description: "Clear conceptual guide to deviation, arithmetic series, and weighted groups.",
        url: "https://www.geeksforgeeks.org/aptitude/average/",
      },
      {
        id: "avg-prac-1",
        category: "practice",
        level: "Practice",
        title: "Average Practice Bank",
        platform: "IndiaBIX",
        description: "Timed placement questions covering age, salary, and replacement problems.",
        url: "https://www.indiabix.com/aptitude/average/",
      },
      {
        id: "avg-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Average Solved Placement Examples",
        platform: "PrepInsta",
        description: "Quick summary of inclusion, exclusion, and multi-cohort average shortcuts.",
        url: "https://prepinsta.com/average/",
      },
    ],
  },

  "profit-and-loss": {
    checklistItems: [
      { id: "pl-base", label: "Anchor Profit/Loss % on Cost Price and Discount % on Marked Price" },
      { id: "pl-eq", label: "Memorize equal-SP gain/loss % net loss rule" },
      { id: "pl-wt", label: "Solve false-weight and successive discount traps" },
    ],
    formulasAndShortcuts: [
      {
        label: "CP–MP–SP Markup Chain",
        expression: "CP / MP = (100 − Discount%) / (100 + Profit%)",
        tip: "Direct ratio bypasses intermediate Selling Price calculations cleanly.",
      },
      {
        label: "Equal Selling Price Trap",
        expression: "Two items sold at same SP (+x% and −x%) ⇒ Net Loss = (x / 10)² %",
        tip: "Never results in no profit, no loss unless their Cost Prices were equal.",
      },
    ],
    resources: [
      {
        id: "pl-vid-1",
        category: "video",
        level: "Intermediate",
        title: "Profit and Loss — Markup, Discount & Dishonest Dealer",
        platform: "YouTube · CareerRide",
        description: "Covers placement favorite false-balance and marked-price discount chains.",
        url: "https://www.youtube.com/watch?v=T2odvmxqi1I",
      },
      {
        id: "pl-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Profit and Loss Complete Concept Notes",
        platform: "GeeksforGeeks",
        description: "Defines CP, SP, MP, equivalent discounts, and dishonest weighting.",
        url: "https://www.geeksforgeeks.org/aptitude/profit-loss/",
      },
      {
        id: "pl-prac-1",
        category: "practice",
        level: "Practice",
        title: "Profit and Loss Practice MCQs",
        platform: "IndiaBIX",
        description: "Standard placement questions with clean algebraic and ratio solutions.",
        url: "https://www.indiabix.com/aptitude/profit-and-loss/",
      },
      {
        id: "pl-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Profit, Loss & Discount Formulas Cheat Sheet",
        platform: "PrepInsta",
        description: "Exam-day quick reference sheet for rapid discount & markup conversions.",
        url: "https://prepinsta.com/profit-and-loss/",
      },
    ],
  },

  "simple-and-compound-interest": {
    checklistItems: [
      { id: "si-rate", label: "Review Simple Interest doubling/tripling years shortcut" },
      { id: "ci-freq", label: "Practice half-yearly & quarterly rate-time adjustments" },
      { id: "ci-diff", label: "Apply 2-year and 3-year CI − SI difference formulas" },
    ],
    formulasAndShortcuts: [
      {
        label: "2-Year & 3-Year CI − SI Difference",
        expression: "2 yr: P(r/100)²;   3 yr: P(r/100)² × (3 + r/100)",
        tip: "Effective rate tree method (e.g. 10% for 2 yr = 21% CI vs 20% SI) solves most OAs.",
      },
      {
        label: "Half-Yearly & Quarterly Compounding",
        expression: "Half-yearly: Rate = R/2, Time = 2T;  Quarterly: Rate = R/4, Time = 4T",
        tip: "Remember to double/quadruple time periods alongside halving/quartering the rate.",
      },
    ],
    resources: [
      {
        id: "sici-vid-1",
        category: "video",
        level: "Intermediate",
        title: "Compound Interest — Tree Method & CI-SI Differences",
        platform: "YouTube · CareerRide",
        description: "Explains fraction compounding without messy exponent arithmetic.",
        url: "https://www.youtube.com/watch?v=PbUZnzncmR4",
      },
      {
        id: "sici-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Simple Interest Theory & Solved Examples",
        platform: "GeeksforGeeks",
        description: "Builds intuition from linear SI growth through installment setups.",
        url: "https://www.geeksforgeeks.org/aptitude/simple-interest-questions-aptitude/",
      },
      {
        id: "sici-prac-1",
        category: "practice",
        level: "Practice",
        title: "Compound Interest Practice Set",
        platform: "IndiaBIX",
        description: "Topic drills covering annual, half-yearly, and CI−SI difference problems.",
        url: "https://www.indiabix.com/aptitude/compound-interest/",
      },
      {
        id: "sici-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "CI Formulas, Effective Rates & Solved Notes",
        platform: "PrepInsta",
        description: "Quick formula lookup for compound growth and installment questions.",
        url: "https://prepinsta.com/compound-interest/",
      },
    ],
  },

  "time-and-work": {
    checklistItems: [
      { id: "tw-lcm", label: "Master LCM Total-Work unit method for multi-worker problems" },
      { id: "tw-alt", label: "Solve alternate-day cycle and leaving-before-completion cases" },
      { id: "tw-mdh", label: "Practice Man-Days-Hours (M1×D1×H1/W1 = M2×D2×H2/W2) chain rule" },
    ],
    formulasAndShortcuts: [
      {
        label: "LCM Total-Work Method",
        expression: "Total Work = LCM(times);  Daily Units = Total Work / Individual Days",
        tip: "Eliminates fraction addition completely when 3+ workers start and stop mid-way.",
      },
      {
        label: "MDH Work Proportionality",
        expression: "(M₁ × D₁ × H₁) / W₁ = (M₂ × D₂ × H₂) / W₂",
        tip: "Keep work (W) in the denominator—more workers/days produce more output.",
      },
    ],
    resources: [
      {
        id: "tw-vid-1",
        category: "video",
        level: "Intermediate",
        title: "Time and Work — LCM & Efficiency Shortcuts",
        platform: "YouTube · CareerRide",
        description: "Shows fast unit-rate modeling for leaving/joining and wage splits.",
        url: "https://www.youtube.com/watch?v=KE7tQf9spPg",
      },
      {
        id: "tw-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Time, Work and Wages Core Concepts",
        platform: "GeeksforGeeks",
        description: "Walks through efficiency ratios, group work rates, and wage sharing.",
        url: "https://www.geeksforgeeks.org/aptitude/time-work-and-wages/",
      },
      {
        id: "tw-prac-1",
        category: "practice",
        level: "Practice",
        title: "Time and Work Problems",
        platform: "IndiaBIX",
        description: "Classic placement bank spanning alternate days, men-women-boys, and wages.",
        url: "https://www.indiabix.com/aptitude/time-and-work/",
      },
      {
        id: "tw-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Work and Time Shortcuts & Solved Set",
        platform: "PrepInsta",
        description: "Summary of chain-rule variations and efficiency ratio tricks.",
        url: "https://prepinsta.com/work-and-time/",
      },
    ],
  },

  "time-speed-and-distance": {
    checklistItems: [
      { id: "tsd-conv", label: "Convert km/h to m/s fluently using × 5/18 and × 18/5" },
      { id: "tsd-rel", label: "Apply relative speed for trains, bridges, and overtaking" },
      { id: "tsd-boat", label: "Solve upstream/downstream boats and harmonic average speed" },
    ],
    formulasAndShortcuts: [
      {
        label: "Average Speed (Equal Distances)",
        expression: "Avg Speed = (2 × u × v) / (u + v)",
        tip: "Never use (u + v) / 2 unless equal TIME intervals were spent at each speed.",
      },
      {
        label: "Boats & Streams Still-Water Recovery",
        expression: "Boat = (Down + Up) / 2;   Stream = (Down − Up) / 2",
        tip: "Convert all speeds into km/h or m/s consistently before dividing by distance.",
      },
    ],
    resources: [
      {
        id: "tsd-vid-1",
        category: "video",
        level: "Intermediate",
        title: "Speed, Distance & Time — Relative Speed & Trains",
        platform: "YouTube · CareerRide",
        description: "Demonstrates train crossing poles/platforms, late-early stops, and relative motion.",
        url: "https://www.youtube.com/watch?v=jzNxXm5twx4",
      },
      {
        id: "tsd-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Speed, Time and Distance Fundamentals",
        platform: "GeeksforGeeks",
        description: "Covers proportionality between speed and time, trains, and relative velocity.",
        url: "https://www.geeksforgeeks.org/aptitude/speed-time-distance/",
      },
      {
        id: "tsd-prac-1",
        category: "practice",
        level: "Practice",
        title: "Time and Distance Practice Questions",
        platform: "IndiaBIX",
        description: "High-frequency placement questions with step-by-step derivations.",
        url: "https://www.indiabix.com/aptitude/time-and-distance/",
      },
      {
        id: "tsd-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "TSD Formulas & Boats/Trains Cheat Sheet",
        platform: "PrepInsta",
        description: "Quick reference covering late/early office arrival formula and trains.",
        url: "https://prepinsta.com/speed-time-and-distance/",
      },
    ],
  },

  "number-series": {
    checklistItems: [
      { id: "nser-diff", label: "Test first and second differences cleanly" },
      { id: "nser-pow", label: "Recognize n² ± k, n³ ± k, and prime-number sequences" },
      { id: "nser-alt", label: "Isolate alternating odd/even index sub-series & wrong terms" },
    ],
    formulasAndShortcuts: [
      {
        label: "3-Step Series Inspection",
        expression: "Slow growth → Differences; Rapid growth → ×k ± c; Oscillating → Alternating",
        tip: "Always verify if consecutive terms alternate up and down before hunting single rules.",
      },
      {
        label: "Wrong-Term Check",
        expression: "Build candidate pattern from the unaffected end of the sequence",
        tip: "If one difference looks off, both neighboring differences will be skewed in opposite ways.",
      },
    ],
    resources: [
      {
        id: "nser-vid-1",
        category: "video",
        level: "Beginner",
        title: "Number & Letter Series — Pattern Recognition Tricks",
        platform: "YouTube · CareerRide",
        description: "Shows fast identification of difference, square, and hybrid multiplication series.",
        url: "https://www.youtube.com/watch?v=gXBuL_FyahE",
      },
      {
        id: "nser-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Number Series Rules & Types",
        platform: "GeeksforGeeks",
        description: "Catalogs geometric, twin, mixed-operator, and cube-offset series patterns.",
        url: "https://www.geeksforgeeks.org/aptitude/number-series-in-quantitative-aptitude/",
      },
      {
        id: "nser-prac-1",
        category: "practice",
        level: "Practice",
        title: "Number Series Reasoning Drills",
        platform: "IndiaBIX",
        description: "Missing-term and wrong-number questions commonly seen in aptitude rounds.",
        url: "https://www.indiabix.com/logical-reasoning/number-series/",
      },
      {
        id: "nser-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Number Series Solved Placement Questions",
        platform: "PrepInsta",
        description: "Exam tricks for quickly breaking hybrid product and difference ladders.",
        url: "https://prepinsta.com/number-series/",
      },
    ],
  },

  "alphabet-series": {
    checklistItems: [
      { id: "aser-ejoty", label: "Memorize EJOTY (5-10-15-20-25) & reverse pairs (sum = 27)" },
      { id: "aser-clus", label: "Track independent letter positions in multi-letter clusters" },
      { id: "aser-fill", label: "Solve continuous blank-fill blocks by factoring total length" },
    ],
    formulasAndShortcuts: [
      {
        label: "EJOTY Quick Alphabet Mapping",
        expression: "E=5, J=10, O=15, T=20, Y=25;  Opposite Letter = 27 − Position",
        tip: "Wrap past Z using mod 26 (e.g., 28 → 28 − 26 = 2 → B).",
      },
      {
        label: "Continuous Blank-Fill Grouping",
        expression: "12 chars → 3×4 or 4×3 blocks;  15 chars → 3×5 or 5×3;  16 chars → 4×4",
        tip: "Look at the longest filled cluster first to spot the repeating motif.",
      },
    ],
    resources: [
      {
        id: "aser-vid-1",
        category: "video",
        level: "Beginner",
        title: "Logical Series — EJOTY & Cluster Pattern Shortcuts",
        platform: "YouTube · CareerRide",
        description: "Walks through numeric and alphabetic position tracking in series tests.",
        url: "https://www.youtube.com/watch?v=gXBuL_FyahE",
      },
      {
        id: "aser-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Letter Series Reasoning Concepts",
        platform: "GeeksforGeeks",
        description: "Covers single-letter, cluster progression, and continuous pattern fills.",
        url: "https://www.geeksforgeeks.org/aptitude/letter-series-reasoning-questions/",
      },
      {
        id: "aser-prac-1",
        category: "practice",
        level: "Practice",
        title: "Letter and Symbol Series Exercises",
        platform: "IndiaBIX",
        description: "Practice questions spanning cyclic shifts and missing cluster patterns.",
        url: "https://www.indiabix.com/logical-reasoning/letter-and-symbol-series/",
      },
      {
        id: "aser-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Alphanumeric & Letter Series Solved Bank",
        platform: "GeeksforGeeks",
        description: "Worked solutions for hybrid letter-digit-symbol sequences.",
        url: "https://www.geeksforgeeks.org/maths/letter-series-solved-questions-and-answers/",
      },
    ],
  },

  "coding-and-decoding": {
    checklistItems: [
      { id: "cd-shift", label: "Identify forward, backward, alternating, and reversal shifts" },
      { id: "cd-opp", label: "Spot opposite-letter ciphers and digit-sum encodings" },
      { id: "cd-sent", label: "Decode sentence-level common-word substitutions by elimination" },
    ],
    formulasAndShortcuts: [
      {
        label: "Opposite Alphabet Pair Rule",
        expression: "A↔Z, B↔Y, C↔X ... M↔N  (Position Sum = 27)",
        tip: "Write first/last 3 letters of plaintext and ciphertext aligned vertically before guessing.",
      },
      {
        label: "Cross / Half-Word Reversal",
        expression: "Split an N-letter word in half, reverse halves, then shift ±k",
        tip: "Test N/2 block swaps whenever shift offsets appear scrambled between ends.",
      },
    ],
    resources: [
      {
        id: "cd-vid-1",
        category: "video",
        level: "Beginner",
        title: "Coding & Decoding — Cipher Tricks & Fast Elimination",
        platform: "YouTube · CareerRide",
        description: "Demonstrates letter shift, positional sum, and sentence elimination ciphers.",
        url: "https://www.youtube.com/watch?v=wwN3mJ-b4FY",
      },
      {
        id: "cd-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Tricks to Solve Coding and Decoding Questions",
        platform: "GeeksforGeeks",
        description: "Covers letter-to-letter, number-symbol, and fictitious-language decoding.",
        url: "https://www.geeksforgeeks.org/aptitude/reasoning-tricks-to-solve-coding-decoding/",
      },
      {
        id: "cd-prac-1",
        category: "practice",
        level: "Practice",
        title: "Artificial Language & Substitution Reasoning",
        platform: "IndiaBIX",
        description: "Practice decoding synthetic phrases and letter transformations quickly.",
        url: "https://www.indiabix.com/logical-reasoning/artificial-language/",
      },
      {
        id: "cd-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Coding-Decoding Patterns & Solved Quiz",
        platform: "PrepInsta",
        description: "Placement patterns covering letter-shift, matrix, and mixed-number codes.",
        url: "https://prepinsta.com/coding-and-decoding/",
      },
    ],
  },

  "blood-relations": {
    checklistItems: [
      { id: "br-tree", label: "Standardize family-tree symbols for generation & spouse links" },
      { id: "br-point", label: "Practice reverse backtracking in pointing-to-a-person clues" },
      { id: "br-expr", label: "Evaluate coded relational expressions from right to left" },
    ],
    formulasAndShortcuts: [
      {
        label: "Pointing Statement Backtracking",
        expression: "Break at 'of my' → build from speaker outward step by step",
        tip: "Never assume a person's gender solely from their first name unless explicit.",
      },
      {
        label: "Coded Expression Shortcuts",
        expression: "Check gender constraints first to eliminate half the options immediately",
        tip: "Watch reversed order notation (e.g., A $ B means B is mother of A vs A is mother of B).",
      },
    ],
    resources: [
      {
        id: "br-vid-1",
        category: "video",
        level: "Beginner",
        title: "Blood Relations — Zero-Mistake Family Trees",
        platform: "YouTube · CareerRide",
        description: "Teaches clean diagramming notation for pointing & coded relation questions.",
        url: "https://www.youtube.com/watch?v=LRdLhfDupMU",
      },
      {
        id: "br-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Blood Relation Reasoning Guide",
        platform: "GeeksforGeeks",
        description: "Explains generation hierarchies, in-law terms, and coded statement rules.",
        url: "https://www.geeksforgeeks.org/aptitude/blood-relation-reasoning/",
      },
      {
        id: "br-prac-1",
        category: "practice",
        level: "Practice",
        title: "Blood Relation Test Practice",
        platform: "IndiaBIX",
        description: "Curated family-tree and coded symbol questions with solutions.",
        url: "https://www.indiabix.com/verbal-reasoning/blood-relation-test/",
      },
      {
        id: "br-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Blood Relations Rules & Solved Placement Bank",
        platform: "PrepInsta",
        description: "Quick terminology glossary and solved placement puzzle patterns.",
        url: "https://prepinsta.com/blood-relations/",
      },
    ],
  },

  "direction-sense": {
    checklistItems: [
      { id: "ds-turn", label: "Track 90° and 45° clockwise/anti-clockwise turns reliably" },
      { id: "ds-pyth", label: "Use Net Δx / Δy coordinates & Pythagoras triples for distance" },
      { id: "ds-shad", label: "Master morning (East sun) vs evening (West sun) shadow alignment" },
    ],
    formulasAndShortcuts: [
      {
        label: "Net Displacement Formula",
        expression: "Distance = √((East − West)² + (North − South)²)",
        tip: "Memorize common triples: (3,4,5), (5,12,13), (8,15,17), (7,24,25).",
      },
      {
        label: "Morning & Evening Shadows",
        expression: "Morning sun in East → shadows fall West; Evening sun in West → shadows fall East",
        tip: "If a shadow falls to your LEFT in the morning, you face North.",
      },
    ],
    resources: [
      {
        id: "ds-vid-1",
        category: "video",
        level: "Beginner",
        title: "Direction Sense Test — Turns, Shadows & Shortest Path",
        platform: "YouTube · CareerRide",
        description: "Walks through turn cancellation, angle rotation, and sunrise/sunset shadow clues.",
        url: "https://www.youtube.com/watch?v=x0WkptLF6oE",
      },
      {
        id: "ds-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Direction Sense Puzzles & Concepts",
        platform: "GeeksforGeeks",
        description: "Explains compass axes, Pythagoras applications, and coded direction clues.",
        url: "https://www.geeksforgeeks.org/aptitude/puzzles-direction/",
      },
      {
        id: "ds-prac-1",
        category: "practice",
        level: "Practice",
        title: "Direction Sense Test Bank",
        platform: "IndiaBIX",
        description: "Timed multi-turn and shadow puzzles for placement test preparation.",
        url: "https://www.indiabix.com/verbal-reasoning/direction-sense-test/",
      },
      {
        id: "ds-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Direction Sense Shortcuts & Solved Examples",
        platform: "PrepInsta",
        description: "Quick reference covering shadow tables and 45-degree ordinal rotations.",
        url: "https://prepinsta.com/direction-sense/",
      },
    ],
  },

  "seating-arrangement": {
    checklistItems: [
      { id: "sa-lin", label: "Solve single-row and dual parallel-row linear arrangements" },
      { id: "sa-circ", label: "Distinguish inward vs outward circular left/right orientation" },
      { id: "sa-neg", label: "Prune invalid branches using negative and relative-span clues" },
    ],
    formulasAndShortcuts: [
      {
        label: "Circular Orientation Rule",
        expression: "Facing Center: Left = Clockwise, Right = Counter-clockwise",
        tip: "When facing OUTWARD, Left and Right swap completely relative to center-facing.",
      },
      {
        label: "Clause Anchor Priority",
        expression: "Place fixed seats first → widest relative span → negative exclusions",
        tip: "Remember 'who' refers to the immediately preceding person; 'and/but' refers to the subject.",
      },
    ],
    resources: [
      {
        id: "sa-vid-1",
        category: "video",
        level: "Intermediate",
        title: "Seating Arrangement — Linear, Circular & Parallel Rows",
        platform: "YouTube · CareerRide",
        description: "Structured approach to translating dense seating constraints without backtracking chaos.",
        url: "https://www.youtube.com/watch?v=GYe98jwCn7g",
      },
      {
        id: "sa-con-1",
        category: "conceptual",
        level: "Intermediate",
        title: "Seating & Logical Arrangement Patterns",
        platform: "GeeksforGeeks",
        description: "Worked puzzle sets covering row, square, and circular seating constraints.",
        url: "https://www.geeksforgeeks.org/aptitude/logical-games-logical-reasoning-questions-and-answers/",
      },
      {
        id: "sa-prac-1",
        category: "practice",
        level: "Practice",
        title: "Seating Arrangement Reasoning Bank",
        platform: "IndiaBIX",
        description: "Multi-question placement sets across circular and row arrangements.",
        url: "https://www.indiabix.com/verbal-reasoning/seating-arrangement/",
      },
      {
        id: "sa-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Seating Arrangement Strategies & Solved Sets",
        platform: "PrepInsta",
        description: "Concise checklist of phrasing traps ('immediately to the left' vs 'second right').",
        url: "https://prepinsta.com/seating-arrangement/",
      },
    ],
  },

  syllogisms: {
    checklistItems: [
      { id: "syl-venn", label: "Draw minimal-overlap Venn diagrams for All, Some, No, Some Not" },
      { id: "syl-pos", label: "Distinguish definite truths from valid 'possibility' conclusions" },
      { id: "syl-eo", label: "Apply Either-Or complementary pair rules accurately" },
    ],
    formulasAndShortcuts: [
      {
        label: "Complementary Either-Or Conditions",
        expression: "Both individually false + Same subject/predicate + (Some + No) or (All + Some Not)",
        tip: "All + No is NEVER a valid Either-Or complementary pair.",
      },
      {
        label: "Possibility Verification Rule",
        expression: "Valid Possibility = Exists at least ONE non-contradictory Venn diagram",
        tip: "Definite conclusions must hold in EVERY possible diagram.",
      },
    ],
    resources: [
      {
        id: "syl-vid-1",
        category: "video",
        level: "Intermediate",
        title: "Syllogism — Venn Diagrams & Either-Or Rules",
        platform: "YouTube · CareerRide",
        description: "Demonstrates Venn diagram deduction and possibility-case verification.",
        url: "https://www.youtube.com/watch?v=knFLfSr35wU",
      },
      {
        id: "syl-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Syllogisms & Venn Diagram Deduction Guide",
        platform: "GeeksforGeeks",
        description: "Explains standard premise types, conversions, and complementary conclusion pairs.",
        url: "https://www.geeksforgeeks.org/aptitude/venn-diagrams-verbal-reasoning-questions-and-answers/",
      },
      {
        id: "syl-prac-1",
        category: "practice",
        level: "Practice",
        title: "Syllogism Practice Set",
        platform: "IndiaBIX",
        description: "Timed placement questions testing definite vs either-or conclusions.",
        url: "https://www.indiabix.com/verbal-reasoning/syllogism/",
      },
      {
        id: "syl-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Syllogism Quick Rules & Case Table",
        platform: "PrepInsta",
        description: "Summary table for All/Some/No/Some-Not implications and Either-Or pairs.",
        url: "https://prepinsta.com/syllogisms/",
      },
    ],
  },

  "reading-comprehension": {
    checklistItems: [
      { id: "rc-map", label: "Practice mapping paragraph roles (claim, evidence, contrast)" },
      { id: "rc-inf", label: "Differentiate explicitly stated facts from valid inferences" },
      { id: "rc-elim", label: "Eliminate extreme, reversed-logic, and out-of-scope distractors" },
    ],
    formulasAndShortcuts: [
      {
        label: "Author Tone & Main Idea Check",
        expression: "Pay special attention to contrast pivots ('however', 'nevertheless', 'yet')",
        tip: "The author's true stance frequently appears right after a contrast pivot.",
      },
      {
        label: "Extreme Word Red Flags",
        expression: "Avoid 'always', 'never', 'solely', 'impossible' unless passage proves 100%",
        tip: "Balanced, evidence-bounded choices usually outperform sweeping claims.",
      },
    ],
    resources: [
      {
        id: "rc-vid-1",
        category: "video",
        level: "Intermediate",
        title: "Reading Comprehension — Passage Mapping & Option Elimination",
        platform: "YouTube · Ananta Chhajer",
        description: "Practical elimination tactics for inference and tone-based comprehension passages.",
        url: "https://www.youtube.com/watch?v=4Ns1jYVuJ7s",
      },
      {
        id: "rc-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Reading Comprehension Question Strategies",
        platform: "GeeksforGeeks",
        description: "Breaks down main-idea, inference, tone, and vocabulary-in-context question types.",
        url: "https://www.geeksforgeeks.org/english/reading-comprehension-questions/",
      },
      {
        id: "rc-prac-1",
        category: "practice",
        level: "Practice",
        title: "Comprehension Passages Practice",
        platform: "IndiaBIX",
        description: "Short and medium placement reading passages with detailed answer keys.",
        url: "https://www.indiabix.com/verbal-ability/comprehension/",
      },
      {
        id: "rc-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Reading Comprehension Notes & Solved Passages",
        platform: "PrepInsta",
        description: "Fast skimming tips and common distractor patterns seen in IT placement tests.",
        url: "https://prepinsta.com/reading-comprehension/",
      },
    ],
  },

  "synonyms-and-antonyms": {
    checklistItems: [
      { id: "sa-root", label: "Review high-frequency Latin/Greek roots & negative prefixes" },
      { id: "sa-pos", label: "Match part-of-speech (noun/verb/adj) strictly when selecting choices" },
      { id: "sa-ctx", label: "Use polarity (+/-) and sentence contrast signals to narrow options" },
    ],
    formulasAndShortcuts: [
      {
        label: "Polarity Elimination Trick",
        expression: "Tag word as (+), (0), or (−) tone → eliminate mismatched polarity choices",
        tip: "When 3 options share positive tone and 1 is negative, an antonym test often highlights the outlier.",
      },
      {
        label: "Root Family Decoding",
        expression: "bene/eu (good), mal (bad), ambi (both), loqu (speak), chron (time)",
        tip: "Pair root recognition with prefix negation (in-, dis-, un-, a-) for rapid guessing.",
      },
    ],
    resources: [
      {
        id: "sa-vid-1",
        category: "video",
        level: "Beginner",
        title: "Synonyms & Antonyms — Root Words & Polarity Tricks",
        platform: "YouTube · Ocean Gurukuls",
        description: "Teaches root-word association and contextual retention for verbal sections.",
        url: "https://www.youtube.com/watch?v=TQcXnToZLpM",
      },
      {
        id: "sa-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "High-Frequency Synonyms Reference List",
        platform: "GeeksforGeeks",
        description: "Structured vocabulary bank grouping words by meaning and usage examples.",
        url: "https://www.geeksforgeeks.org/aptitude/synonyms/",
      },
      {
        id: "sa-prac-1",
        category: "practice",
        level: "Practice",
        title: "Synonyms Practice Exercises",
        platform: "IndiaBIX",
        description: "Placement verbal vocabulary questions with instant solution checks.",
        url: "https://www.indiabix.com/verbal-ability/synonyms/",
      },
      {
        id: "sa-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Antonyms Practice & Solved Vocabulary Set",
        platform: "IndiaBIX",
        description: "Dedicated antonym drills to solidify contrast pairs and subtle connotations.",
        url: "https://www.indiabix.com/verbal-ability/antonyms/",
      },
    ],
  },

  "sentence-correction": {
    checklistItems: [
      { id: "sc-par", label: "Audit parallel grammatical structures in lists & paired conjunctions" },
      { id: "sc-mod", label: "Detect misplaced and dangling introductory modifiers" },
      { id: "sc-comp", label: "Verify logical comparisons ('that of' / 'those of') & concise idiom" },
    ],
    formulasAndShortcuts: [
      {
        label: "Parallelism Balance Check",
        expression: "not only [form X] but also [form X];  both [X] and [X]",
        tip: "Scan right after conjunctions ('and', 'or', 'than') to spot mismatched verbals.",
      },
      {
        label: "Opening Modifier Rule",
        expression: "Introductory modifier comma → Subject immediately following MUST perform it",
        tip: "'Walking into the office, the bug was fixed' is faulty; the engineer must follow the comma.",
      },
    ],
    resources: [
      {
        id: "sc-vid-1",
        category: "video",
        level: "Intermediate",
        title: "Sentence Correction Tricks for Placement Drives",
        platform: "YouTube · TekVora",
        description: "Covers parallelism, modifier placement, and tense harmony in corporate OAs.",
        url: "https://www.youtube.com/watch?v=Iaw4JfFR3hk",
      },
      {
        id: "sc-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Sentence Correction Grammar Rules",
        platform: "GeeksforGeeks",
        description: "Clear examples of parallelism, faulty comparison, and idiomatic usage.",
        url: "https://www.geeksforgeeks.org/aptitude/sentence-correction-verbal-ability/",
      },
      {
        id: "sc-prac-1",
        category: "practice",
        level: "Practice",
        title: "Sentence Correction Practice MCQs",
        platform: "IndiaBIX",
        description: "Placement verbal drills asking you to pick the cleanest phrasing.",
        url: "https://www.indiabix.com/verbal-ability/sentence-correction/",
      },
      {
        id: "sc-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Sentence Correction Rules & Cheat Sheet",
        platform: "PrepInsta",
        description: "Concise checklist of high-frequency sentence improvement rules.",
        url: "https://prepinsta.com/sentence-correction/",
      },
    ],
  },

  "error-spotting": {
    checklistItems: [
      { id: "es-sva", label: "Verify subject-verb agreement across prepositional & 'neither/nor' clauses" },
      { id: "es-prep", label: "Review standard preposition, article, and pronoun-case rules" },
      { id: "es-cond", label: "Check conditional clause tense harmony & countable/uncountable quantifiers" },
    ],
    formulasAndShortcuts: [
      {
        label: "Subject-Verb Agreement Checklist",
        expression: "'Each / Every / Everyone' → Singular;  'Neither A nor B' → agrees with B",
        tip: "Mentally cross out phrases beginning with 'of', 'along with', or 'as well as' to find true subject.",
      },
      {
        label: "Quantifier Precision",
        expression: "Fewer + Countable Plural (bugs);  Less + Uncountable (latency / time)",
        tip: "Use 'between' for two items and 'among' for three or more distinct items.",
      },
    ],
    resources: [
      {
        id: "es-vid-1",
        category: "video",
        level: "Beginner",
        title: "Spot the Error — Articles, Agreement & Grammar Rules",
        platform: "YouTube · CareerRide",
        description: "Explains systematic segment checks for error detection questions.",
        url: "https://www.youtube.com/watch?v=9pzQhtEKepw",
      },
      {
        id: "es-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Tricks to Solve Spotting Errors Questions",
        platform: "GeeksforGeeks",
        description: "Top grammar rules tested in segmented error-detection rounds.",
        url: "https://www.geeksforgeeks.org/english/tricks-to-solve-spotting-errors/",
      },
      {
        id: "es-prac-1",
        category: "practice",
        level: "Practice",
        title: "Spotting Errors Practice Exercises",
        platform: "IndiaBIX",
        description: "Four-segment error identification exercises with clear grammatical notes.",
        url: "https://www.indiabix.com/verbal-ability/spotting-errors/",
      },
      {
        id: "es-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Spotting Errors Solved Questions & Explanations",
        platform: "GeeksforGeeks",
        description: "Annotated placement questions pinpointing subtle tense and preposition bugs.",
        url: "https://www.geeksforgeeks.org/aptitude/spotting-errors-solved-questions-and-answers/",
      },
    ],
  },

  "para-jumbles": {
    checklistItems: [
      { id: "pj-open", label: "Locate the independent opening sentence before testing sequences" },
      { id: "pj-pair", label: "Form mandatory pairs using pronouns, acronyms, and articles (a -> the)" },
      { id: "pj-flow", label: "Verify chronological, cause-effect, and conclusion connectors" },
    ],
    formulasAndShortcuts: [
      {
        label: "Mandatory Pair Formation",
        expression: "Full Noun → Pronoun/Acronym;  Indefinite 'a/an' → Definite 'the'",
        tip: "Linking just two mandatory pairs often eliminates 3 of 4 MCQ sequences at once.",
      },
      {
        label: "Opening Sentence Signals",
        expression: "Introduce subject independently; avoid 'However', 'Therefore', 'These', 'It'",
        tip: "Check whether the final sentence naturally closes or summarizes an argument.",
      },
    ],
    resources: [
      {
        id: "pj-vid-1",
        category: "video",
        level: "Intermediate",
        title: "Para Jumbles — Mandatory Pairs & Opener Elimination",
        platform: "YouTube · Nimisha Bansal",
        description: "Step-by-step technique for spotting mandatory noun-pronoun pairs rapidly.",
        url: "https://www.youtube.com/watch?v=CHWzPBXH4_8",
      },
      {
        id: "pj-con-1",
        category: "conceptual",
        level: "Beginner",
        title: "Para Jumbles Rules & Linking Connectors",
        platform: "GeeksforGeeks",
        description: "Structured guide to opening sentences, transitions, and paragraph coherence.",
        url: "https://www.geeksforgeeks.org/aptitude/para-jumbles-verbal-ability-questions-and-answers/",
      },
      {
        id: "pj-prac-1",
        category: "practice",
        level: "Practice",
        title: "Ordering of Sentences Practice Bank",
        platform: "IndiaBIX",
        description: "Four- and six-sentence para-jumble drills with solved rationales.",
        url: "https://www.indiabix.com/verbal-ability/ordering-of-sentences/",
      },
      {
        id: "pj-ref-1",
        category: "reference",
        level: "Intermediate",
        title: "Para Jumbles Tricks & Solved Examples",
        platform: "PrepInsta",
        description: "Quick placement cheat sheet covering transition cues and chronological order.",
        url: "https://prepinsta.com/para-jumbles/",
      },
    ],
  },
};

export function getAptitudeTopicCurriculum(slug) {
  if (!slug) {
    return {
      checklistItems: [],
      formulasAndShortcuts: [],
      resources: [],
    };
  }
  return (
    APTITUDE_TOPIC_CURRICULUM[slug] || {
      checklistItems: [],
      formulasAndShortcuts: [],
      resources: [],
    }
  );
}

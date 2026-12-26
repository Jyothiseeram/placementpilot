/**
 * Exact dataset extracted from `100 DSA problems.xlsx` (Sheet: `DSA Tracker`, rows 9–108).
 * Single source of truth preserving original serial numbers (1–100), titles,
 * combined Topic / Pattern strings, difficulties (57 Easy, 43 Medium), and original URLs.
 */

export const DSA_COLLECTION_META = {
  slug: "100-dsa-placement-prep",
  title: "100 DSA Problems – Placement Preparation",
  description:
    "Curated 100-problem placement tracker (Easy → Medium) for service-based and product coding rounds. Track your progress, notes, attempt dates, and review status alongside original LeetCode and GeeksforGeeks links.",
  totalProblems: 100,
};

export const DSA_TRACKER_STATUSES = [
  { value: "not_started", label: "Not Started" },
  { value: "in_progress", label: "In Progress" },
  { value: "solved", label: "Solved" },
  { value: "review", label: "Review" },
];

export const VALID_DSA_TRACKER_STATUS_SET = new Set(
  DSA_TRACKER_STATUSES.map((s) => s.value)
);

function slugifyTitle(serialNumber, title) {
  const clean = String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return `dsa-${String(serialNumber).padStart(3, "0")}-${clean}`;
}

function makeUuid(serialNumber) {
  return `d1000000-0000-4000-8000-${String(serialNumber).padStart(12, "0")}`;
}

export function resolveExternalPlatform(url) {
  if (typeof url !== "string") return "External";
  const lower = url.toLowerCase();
  if (lower.includes("leetcode.com")) return "LeetCode";
  if (lower.includes("geeksforgeeks.org")) return "GeeksforGeeks";
  return "External";
}

const RAW_DSA_100_ROWS = [
  [1, "Find the Largest Element in an Array", "Arrays", "https://www.geeksforgeeks.org/problems/largest-element-in-array4009/1", "easy"],
  [2, "Find the Second Largest Element", "Arrays", "https://www.geeksforgeeks.org/problems/second-largest3735/1", "easy"],
  [3, "Reverse an Array", "Arrays", "https://www.geeksforgeeks.org/reverse-an-array/", "easy"],
  [4, "Check if Array Is Sorted", "Arrays", "https://www.geeksforgeeks.org/problems/check-if-an-array-is-sorted0701/1", "easy"],
  [5, "Remove Duplicates from Sorted Array", "Arrays", "https://leetcode.com/problems/remove-duplicates-from-sorted-array/", "easy"],
  [6, "Move Zeroes to End", "Arrays", "https://leetcode.com/problems/move-zeroes/", "easy"],
  [7, "Left Rotate Array by One Place", "Arrays", "https://www.geeksforgeeks.org/problems/rotate-array-by-one2715/1", "easy"],
  [8, "Left Rotate Array by K Places", "Arrays", "https://leetcode.com/problems/rotate-array/", "easy"],
  [9, "Find the Missing Number", "Arrays", "https://leetcode.com/problems/missing-number/", "easy"],
  [10, "Find the Number That Appears Once", "Arrays", "https://leetcode.com/problems/single-number/", "easy"],
  [11, "Maximum Consecutive Ones", "Arrays", "https://leetcode.com/problems/max-consecutive-ones/", "easy"],
  [12, "Two Sum", "Arrays / Hashing", "https://leetcode.com/problems/two-sum/", "easy"],
  [13, "Best Time to Buy and Sell Stock", "Arrays", "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/", "easy"],
  [14, "Majority Element", "Arrays / Hashing", "https://leetcode.com/problems/majority-element/", "easy"],
  [15, "Sort an Array of 0s, 1s and 2s", "Arrays / Sorting", "https://leetcode.com/problems/sort-colors/", "medium"],
  [16, "Reverse a String", "Strings", "https://leetcode.com/problems/reverse-string/", "easy"],
  [17, "Check Palindrome String", "Strings / Two Pointers", "https://leetcode.com/problems/valid-palindrome/", "easy"],
  [18, "Valid Anagram", "Strings / Hashing", "https://leetcode.com/problems/valid-anagram/", "easy"],
  [19, "First Non-Repeating Character", "Strings / Hashing", "https://leetcode.com/problems/first-unique-character-in-a-string/", "easy"],
  [20, "Remove All Duplicate Characters", "Strings / Hashing", "https://www.geeksforgeeks.org/remove-all-duplicates-from-a-given-string/", "easy"],
  [21, "Longest Common Prefix", "Strings", "https://leetcode.com/problems/longest-common-prefix/", "easy"],
  [22, "Valid Palindrome (Ignore Special Characters)", "Strings / Two Pointers", "https://leetcode.com/problems/valid-palindrome/", "easy"],
  [23, "Reverse Words in a String", "Strings", "https://leetcode.com/problems/reverse-words-in-a-string/", "medium"],
  [24, "Longest Substring Without Repeating Characters", "Strings / Sliding Window", "https://leetcode.com/problems/longest-substring-without-repeating-characters/", "medium"],
  [25, "String Compression", "Strings / Two Pointers", "https://leetcode.com/problems/string-compression/", "medium"],
  [26, "Contains Duplicate", "Hashing", "https://leetcode.com/problems/contains-duplicate/", "easy"],
  [27, "Intersection of Two Arrays", "Hashing", "https://leetcode.com/problems/intersection-of-two-arrays/", "easy"],
  [28, "Union of Two Sorted Arrays", "Hashing / Two Pointers", "https://www.geeksforgeeks.org/problems/union-of-two-sorted-arrays-1587115621/1", "easy"],
  [29, "Count Frequency of Elements", "Hashing", "https://www.geeksforgeeks.org/counting-frequencies-of-array-elements/", "easy"],
  [30, "Find Common Elements in Three Sorted Arrays", "Hashing / Two Pointers", "https://www.geeksforgeeks.org/problems/common-elements1132/1", "easy"],
  [31, "Subarray Sum Equals K", "Hashing / Prefix Sum", "https://leetcode.com/problems/subarray-sum-equals-k/", "medium"],
  [32, "Longest Consecutive Sequence", "Hashing", "https://leetcode.com/problems/longest-consecutive-sequence/", "medium"],
  [33, "Pair with Given Sum in Sorted Array", "Two Pointers", "https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/", "easy"],
  [34, "Remove Duplicates from Sorted Array", "Two Pointers", "https://leetcode.com/problems/remove-duplicates-from-sorted-array/", "easy"],
  [35, "Squares of a Sorted Array", "Two Pointers", "https://leetcode.com/problems/squares-of-a-sorted-array/", "easy"],
  [36, "3Sum", "Two Pointers", "https://leetcode.com/problems/3sum/", "medium"],
  [37, "Container With Most Water", "Two Pointers", "https://leetcode.com/problems/container-with-most-water/", "medium"],
  [38, "Sort Colors", "Two Pointers / Sorting", "https://leetcode.com/problems/sort-colors/", "medium"],
  [39, "Maximum Sum Subarray of Size K", "Sliding Window", "https://www.geeksforgeeks.org/problems/max-sum-subarray-of-size-k5313/1", "easy"],
  [40, "Maximum Average Subarray I", "Sliding Window", "https://leetcode.com/problems/maximum-average-subarray-i/", "easy"],
  [41, "Longest Substring Without Repeating Characters", "Sliding Window", "https://leetcode.com/problems/longest-substring-without-repeating-characters/", "medium"],
  [42, "Longest Repeating Character Replacement", "Sliding Window", "https://leetcode.com/problems/longest-repeating-character-replacement/", "medium"],
  [43, "Minimum Size Subarray Sum", "Sliding Window", "https://leetcode.com/problems/minimum-size-subarray-sum/", "medium"],
  [44, "Maximum Number of Vowels in a Substring", "Sliding Window", "https://leetcode.com/problems/maximum-number-of-vowels-in-a-substring-of-given-length/", "medium"],
  [45, "Permutation in String", "Sliding Window", "https://leetcode.com/problems/permutation-in-string/", "medium"],
  [46, "Binary Search", "Binary Search", "https://leetcode.com/problems/binary-search/", "easy"],
  [47, "Search Insert Position", "Binary Search", "https://leetcode.com/problems/search-insert-position/", "easy"],
  [48, "First and Last Position of Element", "Binary Search", "https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/", "medium"],
  [49, "Search in Rotated Sorted Array", "Binary Search", "https://leetcode.com/problems/search-in-rotated-sorted-array/", "medium"],
  [50, "Find Minimum in Rotated Sorted Array", "Binary Search", "https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/", "medium"],
  [51, "Find Peak Element", "Binary Search", "https://leetcode.com/problems/find-peak-element/", "medium"],
  [52, "Sqrt(x)", "Binary Search", "https://leetcode.com/problems/sqrtx/", "easy"],
  [53, "Koko Eating Bananas", "Binary Search on Answer", "https://leetcode.com/problems/koko-eating-bananas/", "medium"],
  [54, "Bubble Sort", "Sorting", "https://www.geeksforgeeks.org/bubble-sort-algorithm/", "easy"],
  [55, "Selection Sort", "Sorting", "https://www.geeksforgeeks.org/selection-sort-algorithm-/", "easy"],
  [56, "Insertion Sort", "Sorting", "https://www.geeksforgeeks.org/insertion-sort-algorithm/", "easy"],
  [57, "Merge Sort", "Sorting / Divide and Conquer", "https://www.geeksforgeeks.org/merge-sort/", "medium"],
  [58, "Merge Intervals", "Sorting / Intervals", "https://leetcode.com/problems/merge-intervals/", "medium"],
  [59, "Insert Interval", "Sorting / Intervals", "https://leetcode.com/problems/insert-interval/", "medium"],
  [60, "Find an Element in a Matrix", "Matrix", "https://www.geeksforgeeks.org/search-in-row-wise-and-column-wise-sorted-matrix/", "easy"],
  [61, "Transpose Matrix", "Matrix", "https://leetcode.com/problems/transpose-matrix/", "easy"],
  [62, "Rotate Image by 90 Degrees", "Matrix", "https://leetcode.com/problems/rotate-image/", "medium"],
  [63, "Spiral Matrix", "Matrix", "https://leetcode.com/problems/spiral-matrix/", "medium"],
  [64, "Set Matrix Zeroes", "Matrix", "https://leetcode.com/problems/set-matrix-zeroes/", "medium"],
  [65, "Search a 2D Matrix", "Matrix / Binary Search", "https://leetcode.com/problems/search-a-2d-matrix/", "medium"],
  [66, "Factorial Using Recursion", "Recursion", "https://www.geeksforgeeks.org/program-for-factorial-of-a-number/", "easy"],
  [67, "Fibonacci Using Recursion", "Recursion", "https://www.geeksforgeeks.org/program-for-nth-fibonacci-number/", "easy"],
  [68, "Power of a Number", "Recursion", "https://leetcode.com/problems/powx-n/", "easy"],
  [69, "Generate All Subsets", "Backtracking", "https://leetcode.com/problems/subsets/", "medium"],
  [70, "Generate Parentheses", "Backtracking", "https://leetcode.com/problems/generate-parentheses/", "medium"],
  [71, "Combination Sum", "Backtracking", "https://leetcode.com/problems/combination-sum/", "medium"],
  [72, "Permutations", "Backtracking", "https://leetcode.com/problems/permutations/", "medium"],
  [73, "Reverse a Linked List", "Linked List", "https://leetcode.com/problems/reverse-linked-list/", "easy"],
  [74, "Middle of the Linked List", "Linked List / Fast & Slow Pointers", "https://leetcode.com/problems/middle-of-the-linked-list/", "easy"],
  [75, "Detect Cycle in Linked List", "Linked List / Fast & Slow Pointers", "https://leetcode.com/problems/linked-list-cycle/", "easy"],
  [76, "Merge Two Sorted Lists", "Linked List", "https://leetcode.com/problems/merge-two-sorted-lists/", "easy"],
  [77, "Remove Nth Node from End", "Linked List / Two Pointers", "https://leetcode.com/problems/remove-nth-node-from-end-of-list/", "medium"],
  [78, "Add Two Numbers", "Linked List", "https://leetcode.com/problems/add-two-numbers/", "medium"],
  [79, "Find Intersection of Two Linked Lists", "Linked List / Two Pointers", "https://leetcode.com/problems/intersection-of-two-linked-lists/", "easy"],
  [80, "Valid Parentheses", "Stack", "https://leetcode.com/problems/valid-parentheses/", "easy"],
  [81, "Implement Stack Using Queues", "Stack / Queue", "https://leetcode.com/problems/implement-stack-using-queues/", "easy"],
  [82, "Implement Queue Using Stacks", "Stack / Queue", "https://leetcode.com/problems/implement-queue-using-stacks/", "easy"],
  [83, "Next Greater Element", "Stack / Monotonic Stack", "https://leetcode.com/problems/next-greater-element-i/", "medium"],
  [84, "Min Stack", "Stack", "https://leetcode.com/problems/min-stack/", "medium"],
  [85, "Daily Temperatures", "Stack / Monotonic Stack", "https://leetcode.com/problems/daily-temperatures/", "medium"],
  [86, "Evaluate Reverse Polish Notation", "Stack", "https://leetcode.com/problems/evaluate-reverse-polish-notation/", "medium"],
  [87, "Maximum Depth of Binary Tree", "Trees / DFS", "https://leetcode.com/problems/maximum-depth-of-binary-tree/", "easy"],
  [88, "Invert Binary Tree", "Trees / DFS", "https://leetcode.com/problems/invert-binary-tree/", "easy"],
  [89, "Inorder Traversal", "Trees / DFS", "https://leetcode.com/problems/binary-tree-inorder-traversal/", "easy"],
  [90, "Preorder and Postorder Traversal", "Trees / DFS", "https://leetcode.com/problems/binary-tree-preorder-traversal/", "easy"],
  [91, "Level Order Traversal", "Trees / BFS", "https://leetcode.com/problems/binary-tree-level-order-traversal/", "medium"],
  [92, "Validate Binary Search Tree", "Trees / BST", "https://leetcode.com/problems/validate-binary-search-tree/", "medium"],
  [93, "Diameter of Binary Tree", "Trees / DFS", "https://leetcode.com/problems/diameter-of-binary-tree/", "easy"],
  [94, "Assign Cookies", "Greedy", "https://leetcode.com/problems/assign-cookies/", "easy"],
  [95, "Jump Game", "Greedy", "https://leetcode.com/problems/jump-game/", "medium"],
  [96, "Gas Station", "Greedy", "https://leetcode.com/problems/gas-station/", "medium"],
  [97, "Climbing Stairs", "Dynamic Programming", "https://leetcode.com/problems/climbing-stairs/", "easy"],
  [98, "House Robber", "Dynamic Programming", "https://leetcode.com/problems/house-robber/", "medium"],
  [99, "Maximum Subarray (Kadane's Algorithm)", "Dynamic Programming / Kadane", "https://leetcode.com/problems/maximum-subarray/", "medium"],
  [100, "Coin Change", "Dynamic Programming", "https://leetcode.com/problems/coin-change/", "medium"],
];

export const DSA_100_PROBLEMS = RAW_DSA_100_ROWS.map(
  ([serialNumber, title, topicPattern, externalUrl, difficulty]) => ({
    id: makeUuid(serialNumber),
    serialNumber,
    slug: slugifyTitle(serialNumber, title),
    title,
    topicPattern,
    externalUrl,
    externalPlatform: resolveExternalPlatform(externalUrl),
    difficulty,
    initialStatus: "not_started",
  })
);

/**
 * Validates the extracted 100-problem DSA dataset against spreadsheet invariants:
 * - 100 total problems with consecutive serial numbers 1–100
 * - 57 Easy, 43 Medium
 * - Non-empty titles, topic patterns, and valid HTTPS URLs
 */
export function validateDsa100Dataset(problems = DSA_100_PROBLEMS) {
  const errors = [];
  if (!Array.isArray(problems) || problems.length !== 100) {
    errors.push(`Expected 100 problems, got ${problems?.length ?? 0}`);
  }

  const seenSerials = new Set();
  const seenSlugs = new Set();
  let easyCount = 0;
  let mediumCount = 0;

  for (const item of problems || []) {
    if (!Number.isInteger(item.serialNumber) || item.serialNumber < 1 || item.serialNumber > 100) {
      errors.push(`Invalid serialNumber: ${item.serialNumber}`);
    } else if (seenSerials.has(item.serialNumber)) {
      errors.push(`Duplicate serialNumber: ${item.serialNumber}`);
    }
    seenSerials.add(item.serialNumber);

    if (!item.slug || seenSlugs.has(item.slug)) {
      errors.push(`Invalid or duplicate slug for #${item.serialNumber}: ${item.slug}`);
    }
    seenSlugs.add(item.slug);

    if (!item.title || !item.title.trim()) {
      errors.push(`Missing title for #${item.serialNumber}`);
    }
    if (!item.topicPattern || !item.topicPattern.trim()) {
      errors.push(`Missing topicPattern for #${item.serialNumber}`);
    }
    if (typeof item.externalUrl !== "string" || !/^https:\/\/.+/.test(item.externalUrl)) {
      errors.push(`Invalid externalUrl for #${item.serialNumber}: ${item.externalUrl}`);
    }
    if (item.difficulty === "easy") easyCount += 1;
    else if (item.difficulty === "medium") mediumCount += 1;
    else errors.push(`Unexpected difficulty for #${item.serialNumber}: ${item.difficulty}`);
  }

  if (easyCount !== 57) errors.push(`Expected 57 Easy problems, got ${easyCount}`);
  if (mediumCount !== 43) errors.push(`Expected 43 Medium problems, got ${mediumCount}`);

  return {
    valid: errors.length === 0,
    total: problems?.length ?? 0,
    easyCount,
    mediumCount,
    errors,
  };
}

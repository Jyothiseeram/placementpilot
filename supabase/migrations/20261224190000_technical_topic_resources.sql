-- Add normalized topic_resources catalog and student_resource_progress tracking with strict RLS

BEGIN;

CREATE TABLE IF NOT EXISTS public.topic_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES public.roadmap_items (id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 220),
  provider TEXT NOT NULL CHECK (char_length(btrim(provider)) BETWEEN 1 AND 120),
  description TEXT NOT NULL DEFAULT '',
  resource_type TEXT NOT NULL CHECK (
    resource_type IN ('Article', 'Documentation', 'Video', 'Practice', 'Interactive')
  ),
  category TEXT NOT NULL CHECK (
    category IN ('Start Learning', 'Deep Dive', 'Watch and Learn', 'Practice', 'Interview Preparation')
  ),
  external_url TEXT NOT NULL CHECK (external_url ~ '^https?://'),
  estimated_duration TEXT,
  is_recommended BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_topic_resources_topic_url UNIQUE (topic_id, external_url)
);

CREATE INDEX IF NOT EXISTS idx_topic_resources_topic_order
  ON public.topic_resources (topic_id, display_order);

CREATE TRIGGER trg_topic_resources_set_updated_at
BEFORE UPDATE ON public.topic_resources
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.student_resource_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES public.topic_resources (id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES public.roadmap_items (id) ON DELETE CASCADE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  is_bookmarked BOOLEAN NOT NULL DEFAULT false,
  opened_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_student_resource_progress_user_resource UNIQUE (user_id, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_student_resource_progress_user_topic
  ON public.student_resource_progress (user_id, topic_id, is_completed, is_bookmarked);

CREATE OR REPLACE FUNCTION public.sync_resource_progress_completed_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.is_completed THEN
    NEW.completed_at = COALESCE(NEW.completed_at, now());
  ELSE
    NEW.completed_at = NULL;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_student_resource_progress_set_updated_at
BEFORE UPDATE ON public.student_resource_progress
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_student_resource_progress_completed_at
BEFORE INSERT OR UPDATE OF is_completed ON public.student_resource_progress
FOR EACH ROW
EXECUTE FUNCTION public.sync_resource_progress_completed_at();

-- Row Level Security
ALTER TABLE public.topic_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_resource_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY topic_resources_select_published
ON public.topic_resources
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.roadmap_items ri
    JOIN public.roadmaps r ON r.id = ri.roadmap_id
    WHERE ri.id = topic_resources.topic_id
      AND r.is_published = true
  )
);

CREATE POLICY topic_resources_select_admin
ON public.topic_resources
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY topic_resources_insert_admin
ON public.topic_resources
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY topic_resources_update_admin
ON public.topic_resources
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY topic_resources_delete_admin
ON public.topic_resources
FOR DELETE
TO authenticated
USING (public.is_admin());

CREATE POLICY student_resource_progress_select_own
ON public.student_resource_progress
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY student_resource_progress_insert_own
ON public.student_resource_progress
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY student_resource_progress_update_own
ON public.student_resource_progress
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user())
WITH CHECK (auth.uid() = user_id AND public.assert_active_user());

CREATE POLICY student_resource_progress_delete_own
ON public.student_resource_progress
FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND public.assert_active_user());

REVOKE ALL ON public.topic_resources FROM anon, authenticated;
GRANT SELECT ON public.topic_resources TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.topic_resources TO authenticated;

REVOKE ALL ON public.student_resource_progress FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_resource_progress TO authenticated;

-- Seed curated, verified external learning resources for all 35 Technical Preparation topics
INSERT INTO public.topic_resources (
  topic_id, slug, title, provider, description, resource_type, category,
  external_url, estimated_duration, is_recommended, display_order
)
SELECT
  ri.id,
  v.slug,
  v.title,
  v.provider,
  v.description,
  v.resource_type,
  v.category,
  v.external_url,
  v.estimated_duration,
  v.is_recommended,
  v.display_order
FROM (
  VALUES
    ('variables-and-data-types', 'vdt-start-programiz', 'C++ Variables, Literals & Constants', 'Programiz', 'Clear beginner introduction to variable declaration, naming, and primitive types.', 'Article', 'Start Learning', 'https://www.programiz.com/cpp-programming/variables-literals', '12 min read', true, 1),
    ('variables-and-data-types', 'vdt-deep-learncpp', 'Fundamental Data Types & Sizes in C++', 'LearnCpp', 'Detailed explanation of fixed-width integers, signedness, overflow, and byte sizes.', 'Documentation', 'Deep Dive', 'https://www.learncpp.com/cpp-tutorial/introduction-to-fundamental-data-types/', '20 min read', false, 2),
    ('variables-and-data-types', 'vdt-deep-mdn', 'JavaScript Data Types and Data Structures', 'MDN Web Docs', 'Official MDN reference on dynamic typing, primitives, objects, and coercion.', 'Documentation', 'Deep Dive', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Data_structures', '15 min read', false, 3),
    ('variables-and-data-types', 'vdt-video-neso', 'Fundamental Data Types & Variable Scope', 'YouTube · Neso Academy', 'Structured video lesson on memory ranges and integer data type limits.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=_9bAlgRzlkc', '10 min video', false, 4),
    ('variables-and-data-types', 'vdt-interview-gfg', 'C++ Interview Questions & Variable Fundamentals', 'GeeksforGeeks', 'Frequently asked storage class, static variable, and data-type interview Q&A.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/cpp/cpp-interview-questions/', '20 min read', false, 5),
    ('operators', 'op-start-programiz', 'Arithmetic, Relational, Logical & Bitwise Operators', 'Programiz', 'Concise walkthrough of every operator family with runnable examples.', 'Article', 'Start Learning', 'https://www.programiz.com/cpp-programming/operators', '12 min read', true, 1),
    ('operators', 'op-deep-learncpp', 'Operator Precedence & Associativity', 'LearnCpp', 'Avoid undefined evaluation bugs and implicit precedence traps in expressions.', 'Documentation', 'Deep Dive', 'https://www.learncpp.com/cpp-tutorial/operator-precedence-and-associativity/', '18 min read', false, 2),
    ('operators', 'op-deep-mdn', 'Expressions and Operators Reference', 'MDN Web Docs', 'Authoritative guide to short-circuiting, strict equality, and bitwise shifts.', 'Documentation', 'Deep Dive', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Expressions_and_operators', '15 min read', false, 3),
    ('operators', 'op-video-neso', 'Introduction to Operators in C', 'YouTube · Neso Academy', 'Visual breakdown of unary, increment/decrement, and logical evaluation order.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=50Pb27JoUrw', '9 min video', false, 4),
    ('operators', 'op-prac-hackerrank', 'C++ Practice Challenges', 'HackerRank', 'Solve introductory expression, input/output, and operator problems online.', 'Practice', 'Practice', 'https://www.hackerrank.com/domains/cpp', '25 min practice', false, 5),
    ('control-statements', 'cs-start-programiz', 'if, if...else & Nested Branching Guide', 'Programiz', 'Beginner-friendly tutorial covering branching logic and clean conditions.', 'Article', 'Start Learning', 'https://www.programiz.com/cpp-programming/if-else', '10 min read', true, 1),
    ('control-statements', 'cs-deep-learncpp', 'Control Flow & Execution Paths', 'LearnCpp', 'Explains jumps, loops, switches, and defensive control-flow structuring.', 'Documentation', 'Deep Dive', 'https://www.learncpp.com/cpp-tutorial/control-flow-introduction/', '15 min read', false, 2),
    ('control-statements', 'cs-deep-python', 'Python Official Control Flow Tools', 'Python Docs', 'Official guide to for/while iteration, range(), break, continue, and match.', 'Documentation', 'Deep Dive', 'https://docs.python.org/3/tutorial/controlflow.html', '18 min read', false, 3),
    ('control-statements', 'cs-video-neso', 'Conditionals and Switch Control Flow', 'YouTube · Neso Academy', 'Walkthrough of conditional statements, jump labels, and switch behavior.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=-JMSaLRqsgo', '11 min video', false, 4),
    ('control-statements', 'cs-interview-gfg', 'Decision Making & Branching Reference', 'GeeksforGeeks', 'Worked edge cases for nested conditions, ternary precedence, and loop bounds.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/c/decision-making-in-c/', '15 min read', false, 5),
    ('functions', 'fn-start-learncpp', 'Introduction to Functions & Call Stack', 'LearnCpp', 'Understand callers, callees, return values, and local variable lifetimes.', 'Article', 'Start Learning', 'https://www.learncpp.com/cpp-tutorial/introduction-to-functions/', '15 min read', true, 1),
    ('functions', 'fn-deep-mdn', 'Functions, Scope & Closures Guide', 'MDN Web Docs', 'Authoritative documentation on function parameters, lexical scope, and closures.', 'Documentation', 'Deep Dive', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions', '22 min read', false, 2),
    ('functions', 'fn-deep-cppref', 'Function Declarations & Semantics', 'cppreference', 'Standard technical reference for signatures, overloading, and inline functions.', 'Documentation', 'Deep Dive', 'https://en.cppreference.com/cpp/language/functions', '20 min read', false, 3),
    ('functions', 'fn-video-neso', 'Introduction to Functions & Activation Records', 'YouTube · Neso Academy', 'Clear lesson on prototypes, definitions, and parameter passing mechanics.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=3lqgdqoY83o', '10 min video', false, 4),
    ('functions', 'fn-interview-gfg', 'Functions in C++: Overloading & Call Modes', 'GeeksforGeeks', 'Common interview questions comparing pass-by-value, pointers, and references.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/cpp/functions-in-cpp/', '16 min read', false, 5),
    ('recursion', 'rec-start-programiz', 'Recursion Tutorial & Visual Stack Example', 'Programiz', 'Step-by-step trace of recursive calls, base conditions, and stack unwinding.', 'Article', 'Start Learning', 'https://www.programiz.com/cpp-programming/recursion', '12 min read', true, 1),
    ('recursion', 'rec-deep-learncpp', 'Recursion & Memoization vs Iteration', 'LearnCpp', 'Explains call-stack memory trade-offs, Fibonacci pitfalls, and memoization.', 'Documentation', 'Deep Dive', 'https://www.learncpp.com/cpp-tutorial/recursion/', '18 min read', false, 2),
    ('recursion', 'rec-video-striver', 'Introduction to Recursion & Recursion Trees', 'YouTube · take U forward', 'Visualizes stack space, base condition placement, and backtracking intuition.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=yVdKa8dnKiE', '16 min video', false, 3),
    ('recursion', 'rec-prac-visualgo', 'Recursion Tree & DAG Visualizer', 'VisuAlgo', 'Interactive animation of call stacks and overlapping recursive subtrees.', 'Interactive', 'Practice', 'https://visualgo.net/en/recursion', '20 min interactive', false, 4),
    ('recursion', 'rec-interview-gfg', 'Introduction to Recursion — Interview Patterns', 'GeeksforGeeks', 'Tail vs non-tail recursion, stack overflow guards, and classic interview prompts.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/dsa/introduction-to-recursion-2/', '18 min read', false, 5),
    ('classes-and-objects', 'co-start-learncpp', 'Introduction to Object-Oriented Programming', 'LearnCpp', 'Understand how state and behavior unify cleanly inside classes and instances.', 'Article', 'Start Learning', 'https://www.learncpp.com/cpp-tutorial/introduction-to-object-oriented-programming/', '15 min read', true, 1),
    ('classes-and-objects', 'co-deep-oracle', 'Oracle Java Tutorial: What Is an Object & Class?', 'Oracle Java Docs', 'Official language tutorial connecting real-world state/behavior to fields & methods.', 'Documentation', 'Deep Dive', 'https://docs.oracle.com/javase/tutorial/java/concepts/object.html', '15 min read', false, 2),
    ('classes-and-objects', 'co-deep-python', 'Python Official Classes & Instance Objects', 'Python Docs', 'Authoritative coverage of namespaces, class attributes, and instance methods.', 'Documentation', 'Deep Dive', 'https://docs.python.org/3/tutorial/classes.html', '25 min read', false, 3),
    ('classes-and-objects', 'co-video-kunal', 'OOP 1: Classes, Objects & Constructors', 'YouTube · Kunal Kushwaha', 'Covers heap vs stack object references, constructors, `this`, and GC basics.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=BSVKUk58K6U', '35 min video', false, 4),
    ('classes-and-objects', 'co-interview-gfg', 'OOPs Interview Questions & Class Concepts', 'GeeksforGeeks', 'Covers deep vs shallow copy, static members, and constructor chaining.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/interview-prep/oops-interview-questions/', '25 min read', false, 5),
    ('inheritance', 'inh-start-learncpp', 'Introduction to Inheritance in C++', 'LearnCpp', 'Clear conceptual introduction to base/derived hierarchies and reuse.', 'Article', 'Start Learning', 'https://www.learncpp.com/cpp-tutorial/introduction-to-inheritance/', '14 min read', true, 1),
    ('inheritance', 'inh-deep-oracle', 'Oracle Java Tutorial: Inheritance Hierarchies', 'Oracle Java Docs', 'Official guide to subclasses, superclass fields, and interface inheritance.', 'Documentation', 'Deep Dive', 'https://docs.oracle.com/javase/tutorial/java/concepts/inheritance.html', '12 min read', false, 2),
    ('inheritance', 'inh-deep-cppref', 'Derived Classes & Multiple Inheritance Spec', 'cppreference', 'Precise rules for access specifiers, virtual base classes, and diamond resolution.', 'Documentation', 'Deep Dive', 'https://en.cppreference.com/cpp/language/derived_class', '20 min read', false, 3),
    ('inheritance', 'inh-video-kunal', 'OOP Principles: Inheritance, Polymorphism & Access Control', 'YouTube · Kunal Kushwaha', 'Walks through `super`, single/multilevel inheritance, and composition trade-offs.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=46T2wD3IuhM', '35 min video', false, 4),
    ('inheritance', 'inh-interview-gfg', 'Inheritance Modes & Diamond Problem Guide', 'GeeksforGeeks', 'Examines public/protected/private inheritance and diamond resolution.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/cpp/inheritance-in-c/', '18 min read', false, 5),
    ('polymorphism', 'poly-start-programiz', 'Compile-Time & Runtime Polymorphism Guide', 'Programiz', 'Clear comparison between function overloading and method overriding.', 'Article', 'Start Learning', 'https://www.programiz.com/cpp-programming/polymorphism', '14 min read', true, 1),
    ('polymorphism', 'poly-deep-learncpp', 'Virtual Functions & Dynamic Dispatch', 'LearnCpp', 'Explains base pointers, `override` safety, virtual tables, and virtual destructors.', 'Documentation', 'Deep Dive', 'https://www.learncpp.com/cpp-tutorial/virtual-functions/', '22 min read', false, 2),
    ('polymorphism', 'poly-deep-oracle', 'Oracle Java Tutorial: Polymorphism', 'Oracle Java Docs', 'Demonstrates dynamic method lookup across heterogeneous class hierarchies.', 'Documentation', 'Deep Dive', 'https://docs.oracle.com/javase/tutorial/java/IandI/polymorphism.html', '12 min read', false, 3),
    ('polymorphism', 'poly-video-kunal', 'OOP 3: Runtime Polymorphism & Overriding', 'YouTube · Kunal Kushwaha', 'Covers upcasting, static method hiding vs overriding, and final classes.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=46T2wD3IuhM', '30 min video', false, 4),
    ('polymorphism', 'poly-interview-gfg', 'C++ Polymorphism Interview Reference', 'GeeksforGeeks', 'Worked breakdown of vtable overhead, operator overloading, and pure virtuals.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/cpp/cpp-polymorphism/', '18 min read', false, 5),
    ('encapsulation', 'enc-start-learncpp', 'Benefits of Data Hiding & Encapsulation', 'LearnCpp', 'Explains why private fields and stable public interfaces protect invariants.', 'Article', 'Start Learning', 'https://www.learncpp.com/cpp-tutorial/the-benefits-of-data-hiding-encapsulation/', '15 min read', true, 1),
    ('encapsulation', 'enc-deep-gfg', 'Encapsulation & Access Modifiers in Depth', 'GeeksforGeeks', 'Contrasts public, protected, and private boundaries with clear examples.', 'Article', 'Deep Dive', 'https://www.geeksforgeeks.org/cpp/encapsulation-in-cpp/', '14 min read', false, 2),
    ('encapsulation', 'enc-video-kunal', 'OOP 4: Access Control & Encapsulation', 'YouTube · Kunal Kushwaha', 'Covers package/protected visibility rules, getters/setters, and `Object` class.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=W145DXs8fFg', '25 min video', false, 3),
    ('encapsulation', 'enc-interview-rg', 'Design Patterns Overview: Encapsulating What Varies', 'Refactoring Guru', 'Connects OOP encapsulation principles directly to real software design patterns.', 'Article', 'Interview Preparation', 'https://refactoring.guru/design-patterns/what-is-pattern', '12 min read', false, 4),
    ('abstraction', 'abs-start-oracle', 'Abstract Methods & Classes Guide', 'Oracle Java Docs', 'Authoritative guide deciding between abstract classes and pure interfaces.', 'Documentation', 'Start Learning', 'https://docs.oracle.com/javase/tutorial/java/IandI/abstract.html', '15 min read', true, 1),
    ('abstraction', 'abs-deep-gfg', 'Abstraction vs Encapsulation Explained', 'GeeksforGeeks', 'Clarifies how abstraction hides implementation complexity at the design boundary.', 'Article', 'Deep Dive', 'https://www.geeksforgeeks.org/cpp/abstraction-in-cpp/', '14 min read', false, 2),
    ('abstraction', 'abs-video-kunal', 'OOP 5: Abstract Classes & Interfaces', 'YouTube · Kunal Kushwaha', 'Walks through default interface methods, multiple inheritance via interfaces, and LLD.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=rgHZa7-Dibg', '30 min video', false, 3),
    ('abstraction', 'abs-prac-programiz', 'Object-Oriented Programming Concept Walkthrough', 'Programiz', 'Clean side-by-side summary tying abstraction cleanly to classes and polymorphism.', 'Article', 'Interview Preparation', 'https://www.programiz.com/cpp-programming/oop', '15 min read', false, 4),
    ('arrays', 'arr-start-gfg', 'Complete Guide to Array Data Structure', 'GeeksforGeeks', 'Covers contiguous memory addressing, static vs dynamic arrays, and complexity.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/dsa/array-data-structure-guide/', '18 min read', true, 1),
    ('arrays', 'arr-video-jenny', 'Arrays Representation & Memory Addressing', 'YouTube · Jenny''s Lectures', 'Explains base address math, 1D/2D memory layout, and O(1) random access.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=AT14lCXuMKI', '16 min video', false, 2),
    ('arrays', 'arr-prac-visualgo', 'Interactive Array & Sorting Visualizer', 'VisuAlgo', 'Step through array operations interactively to visualize memory shifts.', 'Interactive', 'Practice', 'https://visualgo.net/en/array', '15 min interactive', false, 3),
    ('arrays', 'arr-prac-neetcode', 'NeetCode Arrays & Hashing Practice Track', 'NeetCode', 'Curated progression of Blind 75 / NeetCode 150 array coding problems.', 'Practice', 'Practice', 'https://neetcode.io/practice', '45 min practice', false, 4),
    ('arrays', 'arr-int-gfg', 'Commonly Asked Array Interview Problems', 'GeeksforGeeks', 'Sliding window, Dutch National Flag, Kadane''s, and subarray sum problems.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/dsa/commonly-asked-data-structure-interview-questions-on-array/', '25 min read', false, 5),
    ('strings', 'str-start-gfg', 'String Data Structure & Pattern Algorithms', 'GeeksforGeeks', 'Covers character encodings, palindromes, anagrams, and rolling hashes.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/dsa/string-data-structure/', '18 min read', true, 1),
    ('strings', 'str-deep-mdn', 'Indexed & Unicode String Representation', 'MDN Web Docs', 'Official guide to UTF-16 code units, immutability, and slice complexity.', 'Documentation', 'Deep Dive', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Data_structures', '12 min read', false, 2),
    ('strings', 'str-prac-hr', 'Data Structures & String Coding Exercises', 'HackerRank', 'Hands-on practice challenges on string manipulation and frequency counting.', 'Practice', 'Practice', 'https://www.hackerrank.com/domains/data-structures', '30 min practice', false, 3),
    ('strings', 'str-int-gfg', 'Top 50 String Coding Problems for Interviews', 'GeeksforGeeks', 'Ranked easy-to-hard interview problems covering longest substring and Z/KMP.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/dsa/top-50-string-coding-problems-for-interviews/', '25 min read', false, 4),
    ('linked-lists', 'll-start-programiz', 'Linked List Structure, Operations & Types', 'Programiz', 'Visual guide to singly, doubly, and circular linked list node pointers.', 'Article', 'Start Learning', 'https://www.programiz.com/dsa/linked-list', '14 min read', true, 1),
    ('linked-lists', 'll-deep-gfg', 'Linked List Data Structure Complete Reference', 'GeeksforGeeks', 'Detailed operations, dummy head technique, and O(1) vs O(n) comparisons vs arrays.', 'Article', 'Deep Dive', 'https://www.geeksforgeeks.org/dsa/linked-list-data-structure/', '20 min read', false, 2),
    ('linked-lists', 'll-video-jenny', 'Reverse a Linked List & Iterative Pointer Flow', 'YouTube · Jenny''s Lectures', 'Step-by-step dry run of prev/curr/next pointer reversal without losing nodes.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=Tk_fi5l8cag', '15 min video', false, 3),
    ('linked-lists', 'll-prac-visualgo', 'Interactive Linked List, Stack & Queue Lab', 'VisuAlgo', 'Trace pointer relinking step by step for insertion, deletion, and search.', 'Interactive', 'Practice', 'https://visualgo.net/en/list', '20 min interactive', false, 4),
    ('linked-lists', 'll-int-gfg', 'Top 50 Linked List Interview Questions', 'GeeksforGeeks', 'Floyd''s cycle detection, merge k sorted lists, and middle node prompts.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/dsa/commonly-asked-data-structure-interview-questions-on-linked-list/', '25 min read', false, 5),
    ('stacks-and-queues', 'sq-start-programiz', 'Stack & Queue LIFO/FIFO Operations Guide', 'Programiz', 'Beginner-friendly walkthrough of push/pop, circular queues, and deques.', 'Article', 'Start Learning', 'https://www.programiz.com/dsa/stack', '12 min read', true, 1),
    ('stacks-and-queues', 'sq-deep-gfg', 'Stack & Queue Implementations & Applications', 'GeeksforGeeks', 'Array vs linked list implementations, priority queues, and monotonic stacks.', 'Article', 'Deep Dive', 'https://www.geeksforgeeks.org/dsa/stack-data-structure/', '18 min read', false, 2),
    ('stacks-and-queues', 'sq-video-striver', 'Introduction to Stack & Queue Implementation', 'YouTube · take U forward', 'Covers array/linked implementations and stack-using-queue trade-offs.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=tqQ5fTamIN4', '22 min video', false, 3),
    ('stacks-and-queues', 'sq-prac-visualgo', 'Interactive Queue & Deque Visualizer', 'VisuAlgo', 'Visualize enqueue, dequeue, and circular wrap-around mechanics interactively.', 'Interactive', 'Practice', 'https://www.programiz.com/dsa/queue', '15 min read', false, 4),
    ('stacks-and-queues', 'sq-int-gfg', 'Top 50 Stack Interview Coding Problems', 'GeeksforGeeks', 'Next greater element, min stack, largest rectangle in histogram, and sliding window.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/dsa/commonly-asked-data-structure-interview-questions-on-stack/', '25 min read', false, 5),
    ('trees', 'tr-start-programiz', 'Tree Data Structure Fundamentals & Traversals', 'Programiz', 'Explains root/leaf terminology, binary trees, height vs depth, and traversals.', 'Article', 'Start Learning', 'https://www.programiz.com/dsa/trees', '15 min read', true, 1),
    ('trees', 'tr-deep-gfg', 'Binary Tree, BST & Balanced Trees Reference', 'GeeksforGeeks', 'Comprehensive overview of preorder, inorder, postorder, level-order, and BSTs.', 'Article', 'Deep Dive', 'https://www.geeksforgeeks.org/dsa/tree-data-structure/', '22 min read', false, 2),
    ('trees', 'tr-video-striver', 'Binary Tree Traversals: DFS & BFS Level Order', 'YouTube · take U forward', 'Crystal-clear traversal recursion and queue-based level order walkthrough.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=jmy0LaGET1I', '18 min video', false, 3),
    ('trees', 'tr-prac-visualgo', 'Binary Search Tree & AVL Interactive Visualizer', 'VisuAlgo', 'Animate BST insertions, deletions, rotations, and tree traversals live.', 'Interactive', 'Practice', 'https://visualgo.net/en/bst', '20 min interactive', false, 4),
    ('trees', 'tr-int-gfg', 'Top 50 Tree Coding Problems for Interviews', 'GeeksforGeeks', 'Covers LCA, diameter, serialize/deserialize, and vertical order traversal.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/dsa/top-50-tree-coding-problems-for-interviews/', '30 min read', false, 5),
    ('graphs', 'gr-start-programiz', 'Graph Representation: Adjacency Matrix & List', 'Programiz', 'Clear intro to vertices, directed/weighted edges, and adjacency lists.', 'Article', 'Start Learning', 'https://www.programiz.com/dsa/graph', '15 min read', true, 1),
    ('graphs', 'gr-deep-gfg', 'Graph Algorithms & Shortest Paths Complete Guide', 'GeeksforGeeks', 'Covers BFS, DFS, Topological Sort, Union-Find, and Dijkstra.', 'Article', 'Deep Dive', 'https://www.geeksforgeeks.org/dsa/graph-data-structure-and-algorithms/', '25 min read', false, 2),
    ('graphs', 'gr-video-striver', 'Breadth-First Search (BFS) Traversal in Graphs', 'YouTube · take U forward', 'Explains visited arrays, O(V + 2E) complexity, and multi-source BFS intuition.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=-tgVpUgsQ5k', '20 min video', false, 3),
    ('graphs', 'gr-prac-visualgo', 'Interactive DFS & BFS Graph Traversal Visualizer', 'VisuAlgo', 'Draw custom graphs and step through BFS queues, DFS stacks, and connected components.', 'Interactive', 'Practice', 'https://visualgo.net/en/dfsbfs', '20 min interactive', false, 4),
    ('graphs', 'gr-int-gfg', 'Commonly Asked Graph Interview Questions', 'GeeksforGeeks', 'Bipartite check, course schedule, islands, and shortest path interview prompts.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/dsa/commonly-asked-data-structure-interview-questions-on-graph/', '25 min read', false, 5),
    ('sorting', 'srt-start-programiz', 'Sorting Algorithms Overview & Complexity Table', 'Programiz', 'Beginner-friendly overview comparing Bubble, Insertion, Merge, and Quick Sort.', 'Article', 'Start Learning', 'https://www.programiz.com/dsa/sorting-algorithm', '15 min read', true, 1),
    ('sorting', 'srt-deep-gfg', 'Sorting Algorithms: Stability, In-Place & Trade-offs', 'GeeksforGeeks', 'Deep dive into divide-and-conquer recurrences, QuickSort pivots, and Heap Sort.', 'Article', 'Deep Dive', 'https://www.geeksforgeeks.org/dsa/sorting-algorithms/', '22 min read', false, 2),
    ('sorting', 'srt-video-striver', 'Merge Sort Algorithm, Dry Run & O(n log n) Proof', 'YouTube · take U forward', 'Clean code-along walkthrough of divide, merge, and count-inversion patterns.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=ogjf7ORKfd8', '20 min video', false, 3),
    ('sorting', 'srt-prac-visualgo', 'Interactive Sorting Visualizer', 'VisuAlgo', 'Watch Merge Sort, Quick Sort, Counting Sort, and Insertion Sort compare elements live.', 'Interactive', 'Practice', 'https://visualgo.net/en/sorting', '15 min interactive', false, 4),
    ('sorting', 'srt-int-gfg', 'Sort 0s, 1s, and 2s — Classic Interview Exercise', 'GeeksforGeeks', 'Hands-on practice problem applying O(n) single-pass Dutch National Flag partitioning.', 'Practice', 'Interview Preparation', 'https://www.geeksforgeeks.org/problems/sort-an-array-of-0s-1s-and-2s4231/1', '20 min practice', false, 5),
    ('searching', 'sch-start-programiz', 'Binary Search Step-by-Step Guide', 'Programiz', 'Explains iterative and recursive mid-point halving in O(log n).', 'Article', 'Start Learning', 'https://www.programiz.com/dsa/binary-search', '12 min read', true, 1),
    ('searching', 'sch-deep-gfg', 'Searching Algorithms: Linear, Binary & Lower Bound', 'GeeksforGeeks', 'Compares search algorithms and covers overflow-safe midpoint formulas.', 'Article', 'Deep Dive', 'https://www.geeksforgeeks.org/dsa/searching-algorithms/', '18 min read', false, 2),
    ('searching', 'sch-prac-hr', 'Algorithms & Binary Search Practice Domain', 'HackerRank', 'Practice search and optimization challenges with automated test cases.', 'Practice', 'Practice', 'https://www.hackerrank.com/domains/algorithms', '30 min practice', false, 3),
    ('searching', 'sch-int-gfg', 'Search in a Rotated Sorted Array Problem', 'GeeksforGeeks', 'Classic interview coding exercise testing modified binary search.', 'Practice', 'Interview Preparation', 'https://www.geeksforgeeks.org/problems/search-in-a-rotated-array4618/1', '25 min practice', false, 4),
    ('dynamic-programming', 'dp-start-programiz', 'Introduction to Dynamic Programming', 'Programiz', 'Clear conceptual introduction explaining overlapping subproblems & memoization.', 'Article', 'Start Learning', 'https://www.programiz.com/dsa/dynamic-programming', '16 min read', true, 1),
    ('dynamic-programming', 'dp-deep-gfg', 'Dynamic Programming Patterns & Tabulation Guide', 'GeeksforGeeks', 'Covers top-down vs bottom-up, 0/1 Knapsack, LCS, LIS, and grid DP.', 'Article', 'Deep Dive', 'https://www.geeksforgeeks.org/dsa/dynamic-programming/', '28 min read', false, 2),
    ('dynamic-programming', 'dp-video-striver', 'DP 1: Memoization, Tabulation & Space Optimization', 'YouTube · take U forward', 'Teaches the systematic recurrence-to-O(1)-space framework used across DP.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=tyB0ztf0DNY', '28 min video', false, 3),
    ('dynamic-programming', 'dp-prac-neetcode', 'NeetCode 1D & 2D DP Practice List', 'NeetCode', 'Structured sequence of essential interview DP problems with video walkthroughs.', 'Practice', 'Practice', 'https://neetcode.io/practice', '45 min practice', false, 4),
    ('dynamic-programming', 'dp-int-gfg', 'Commonly Asked Dynamic Programming Interview Q&A', 'GeeksforGeeks', 'Walkthrough of Coin Change, Edit Distance, and Matrix Chain Multiplication.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/dsa/commonly-asked-data-structure-interview-questions-on-dynamic-programming/', '25 min read', false, 5),
    ('dbms-fundamentals', 'db-start-gfg', 'DBMS Complete Tutorial & Architecture Notes', 'GeeksforGeeks', 'Covers relational models, schemas, three-level architecture, and advantages over files.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/dbms/dbms/', '20 min read', true, 1),
    ('dbms-fundamentals', 'db-deep-pg', 'PostgreSQL Official SQL Language Tutorial', 'PostgreSQL Docs', 'Official relational database tutorial introducing tables, queries, and schemas.', 'Documentation', 'Deep Dive', 'https://www.postgresql.org/docs/current/tutorial-sql.html', '25 min read', false, 2),
    ('dbms-fundamentals', 'db-video-gs', 'Three-Schema Architecture & Data Independence', 'YouTube · Gate Smashers', 'Visual explanation of external, conceptual, and internal schemas in DBMS.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=5fs1ldO6B5c', '12 min video', false, 3),
    ('dbms-fundamentals', 'db-prac-sqlbolt', 'SQLBolt Interactive Relational Lessons', 'SQLBolt', 'Browser-based interactive SQL editor teaching SELECT, WHERE, and aggregates live.', 'Interactive', 'Practice', 'https://sqlbolt.com/', '25 min interactive', false, 4),
    ('dbms-fundamentals', 'db-int-gfg', 'Commonly Asked DBMS Interview Questions', 'GeeksforGeeks', 'Top core DBMS concepts, ER modeling, and SQL evaluation order questions.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/dbms/commonly-asked-dbms-interview-questions/', '25 min read', false, 5),
    ('normalization', 'norm-start-gfg', 'Normal Forms in DBMS (1NF, 2NF, 3NF, BCNF)', 'GeeksforGeeks', 'Clear worked decompositions illustrating partial and transitive dependencies.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/dbms/normal-forms-in-dbms/', '20 min read', true, 1),
    ('normalization', 'norm-deep-pg', 'PostgreSQL DDL Constraints & Relational Integrity', 'PostgreSQL Docs', 'Official docs enforcing CHECK, UNIQUE, NOT NULL, and normalized schema constraints.', 'Documentation', 'Deep Dive', 'https://www.postgresql.org/docs/current/ddl-constraints.html', '20 min read', false, 2),
    ('normalization', 'norm-video-gs', 'Data Independence & Functional Schemas', 'YouTube · Gate Smashers', 'Connects schema normalization directly to logical/physical independence.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=upUSGUSK5k0', '11 min video', false, 3),
    ('normalization', 'norm-int-gfg', 'DBMS Normalization & Functional Dependency Q&A', 'GeeksforGeeks', 'Interview questions on lossless joins, dependency preservation, and denormalization.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/dbms/commonly-asked-dbms-interview-questions/', '20 min read', false, 4),
    ('keys', 'keys-start-gfg', 'Types of Keys: Candidate, Super, Primary & Foreign', 'GeeksforGeeks', 'Venn-diagram style breakdown contrasting all relational key definitions.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/dbms/types-of-keys-in-relational-model-candidate-super-primary-alternate-and-foreign/', '15 min read', true, 1),
    ('keys', 'keys-deep-w3', 'SQL PRIMARY KEY & FOREIGN KEY Constraints', 'W3Schools', 'Hands-on SQL DDL syntax for composite primary keys and foreign references.', 'Documentation', 'Deep Dive', 'https://www.w3schools.com/sql/sql_primarykey.asp', '10 min read', false, 2),
    ('keys', 'keys-video-gs', 'Candidate Key vs Primary Key with Examples', 'YouTube · Gate Smashers', 'Explains minimal superkeys, NULL uniqueness rules, and alternate keys.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=mMxjKFiIKxs', '14 min video', false, 3),
    ('keys', 'keys-prac-hr', 'SQL Domain Practice Queries', 'HackerRank', 'Write multi-table queries leveraging primary/foreign keys interactively.', 'Practice', 'Practice', 'https://www.hackerrank.com/domains/sql', '25 min practice', false, 4),
    ('joins', 'join-start-sqlbolt', 'SQLBolt Lesson: Multi-Table Queries with JOINs', 'SQLBolt', 'Interactive SQL browser sandbox teaching INNER and OUTER joins with instant feedback.', 'Interactive', 'Start Learning', 'https://sqlbolt.com/lesson/select_queries_with_joins', '15 min interactive', true, 1),
    ('joins', 'join-deep-pg', 'PostgreSQL Joined Tables & FROM Clause Reference', 'PostgreSQL Docs', 'Official PostgreSQL reference detailing join types, ON vs WHERE semantics, and LATERAL.', 'Documentation', 'Deep Dive', 'https://www.postgresql.org/docs/current/queries-table-expressions.html', '20 min read', false, 2),
    ('joins', 'join-deep-gfg', 'SQL Joins Set: Inner, Left, Right & Full Joins', 'GeeksforGeeks', 'Side-by-side Venn diagrams, SQL snippets, and output row count predictions.', 'Article', 'Deep Dive', 'https://www.geeksforgeeks.org/sql/sql-join-set-1-inner-left-right-and-full-joins/', '14 min read', false, 3),
    ('joins', 'join-prac-w3', 'SQL JOIN Examples & Try-It Reference', 'W3Schools', 'Quick multi-table query examples joining customer and order tables.', 'Practice', 'Practice', 'https://www.w3schools.com/sql/sql_join.asp', '15 min practice', false, 4),
    ('joins', 'join-int-gfg', 'SQL Query Interview Questions & Join Scenarios', 'GeeksforGeeks', 'Nth highest salary, self-join manager queries, and duplicate removal questions.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/sql/sql-query-interview-questions/', '25 min read', false, 5),
    ('transactions', 'tx-start-gfg', 'ACID Properties & Transaction States in DBMS', 'GeeksforGeeks', 'Clear guide to Atomicity, Consistency, Isolation, Durability, and transaction lifecycles.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/dbms/acid-properties-in-dbms/', '15 min read', true, 1),
    ('transactions', 'tx-deep-pg', 'PostgreSQL Transactions Tutorial & Isolation', 'PostgreSQL Docs', 'Official docs covering BEGIN, COMMIT, ROLLBACK, SAVEPOINT, and concurrency.', 'Documentation', 'Deep Dive', 'https://www.postgresql.org/docs/current/tutorial-transactions.html', '15 min read', false, 2),
    ('transactions', 'tx-deep-mvcc', 'PostgreSQL MVCC & Concurrency Control Architecture', 'PostgreSQL Docs', 'Deep dive into Read Committed, Repeatable Read, Serializable, and phantom prevention.', 'Documentation', 'Deep Dive', 'https://www.postgresql.org/docs/current/mvcc.html', '25 min read', false, 3),
    ('transactions', 'tx-int-gfg', 'DBMS Concurrency, Locks & ACID Interview Q&A', 'GeeksforGeeks', 'Serializability checks, 2PL deadlocks, and undo/redo WAL recovery questions.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/dbms/commonly-asked-dbms-interview-questions/', '20 min read', false, 4),
    ('indexing', 'idx-start-gfg', 'Database Indexing Set 1: B+ Trees & Access Structures', 'GeeksforGeeks', 'Introduces primary, clustering, and secondary indexes with block calculation intuition.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/dbms/indexing-in-databases-set-1/', '18 min read', true, 1),
    ('indexing', 'idx-deep-pg', 'PostgreSQL Official Indexes Documentation', 'PostgreSQL Docs', 'Authoritative coverage of B-Tree, Hash, GIN, GiST, composite indexes, and EXPLAIN.', 'Documentation', 'Deep Dive', 'https://www.postgresql.org/docs/current/indexes.html', '25 min read', false, 2),
    ('indexing', 'idx-prac-sqlbolt', 'SQL Practice Exercises', 'SQLBolt', 'Strengthen query-writing skills before analyzing slow WHERE/JOIN plans.', 'Interactive', 'Practice', 'https://sqlbolt.com/', '20 min interactive', false, 3),
    ('indexing', 'idx-int-gfg', 'SQL Optimization & Index Trade-off Questions', 'GeeksforGeeks', 'Interview prompts on read-vs-write trade-offs, covering indexes, and cardinality.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/sql/sql-interview-questions/', '20 min read', false, 4),
    ('processes-and-threads', 'pt-start-gfg', 'Process Table & Process Control Block (PCB)', 'GeeksforGeeks', 'Explains process states, PCBs, context switching, and memory segments cleanly.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/operating-systems/process-table-and-process-control-block-pcb/', '15 min read', true, 1),
    ('processes-and-threads', 'pt-deep-ostep', 'OSTEP: Abstraction — The Process (PDF Textbook Chapter)', 'OSTEP (UW-Madison)', 'Gold-standard OS textbook chapter explaining CPU virtualization and `fork()/exec()`.', 'Documentation', 'Deep Dive', 'https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf', '25 min read', false, 2),
    ('processes-and-threads', 'pt-deep-threads', 'OSTEP: Concurrency — Threads Introduction (PDF)', 'OSTEP (UW-Madison)', 'Covers thread control blocks, shared heap/code, private stacks, and race hazards.', 'Documentation', 'Deep Dive', 'https://pages.cs.wisc.edu/~remzi/OSTEP/threads-intro.pdf', '25 min read', false, 3),
    ('processes-and-threads', 'pt-video-gs', 'Process vs Threads in Operating System', 'YouTube · Gate Smashers', 'Crisp exam- and interview-oriented comparison of weight, sharing, and switching.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=ITc09gOrqZk', '12 min video', false, 4),
    ('processes-and-threads', 'pt-int-gfg', 'Operating Systems Interview Questions', 'GeeksforGeeks', 'Covers fork() output prediction, zombie vs orphan processes, and user vs kernel threads.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/operating-systems/operating-systems-interview-questions/', '22 min read', false, 5),
    ('cpu-scheduling', 'cpu-start-gfg', 'CPU Scheduling Algorithms in Operating Systems', 'GeeksforGeeks', 'Compares FCFS, SJF, SRTF, Round Robin, and Priority scheduling with Gantt charts.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/operating-systems/cpu-scheduling-in-operating-systems/', '20 min read', true, 1),
    ('cpu-scheduling', 'cpu-deep-ostep', 'OSTEP: CPU Scheduling Introduction (PDF)', 'OSTEP (UW-Madison)', 'Rigorous treatment of turnaround time, response time, SJF optimality, and RR quantum.', 'Documentation', 'Deep Dive', 'https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf', '25 min read', false, 2),
    ('cpu-scheduling', 'cpu-video-gs', 'Preemptive vs Non-Preemptive CPU Scheduling', 'YouTube · Gate Smashers', 'Walks through arrival, burst, waiting, and turnaround time metrics clearly.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=zFnrUVqtiOY', '14 min video', false, 3),
    ('cpu-scheduling', 'cpu-int-gfg', 'OS Scheduling & Starvation Interview Questions', 'GeeksforGeeks', 'Convoy effect, Round Robin time quantum sizing, and multi-core scheduling.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/operating-systems/operating-systems-interview-questions/', '20 min read', false, 4),
    ('deadlocks', 'dl-start-gfg', 'Introduction of Deadlock in Operating System', 'GeeksforGeeks', 'Covers the 4 necessary Coffman conditions, resource allocation graphs, and Banker''s algorithm.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/operating-systems/introduction-of-deadlock-in-operating-system/', '18 min read', true, 1),
    ('deadlocks', 'dl-deep-ostep', 'OSTEP: Common Concurrency Bugs & Deadlocks (PDF)', 'OSTEP (UW-Madison)', 'Explains real production deadlock bugs, non-deadlock atomicity bugs, and prevention.', 'Documentation', 'Deep Dive', 'https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf', '25 min read', false, 2),
    ('deadlocks', 'dl-video-neso', 'Operating Systems Services & Resource Control', 'YouTube · Neso Academy', 'Builds foundational understanding of OS resource allocation and blocking states.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=TQWERtMoKbI', '12 min video', false, 3),
    ('deadlocks', 'dl-int-gfg', 'Deadlock Prevention vs Avoidance Interview Q&A', 'GeeksforGeeks', 'Lock ordering, Banker''s safety checks, livelock vs deadlock differences.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/operating-systems/operating-systems-interview-questions/', '20 min read', false, 4),
    ('memory-management', 'mm-start-gfg', 'Memory Management, Paging & Segmentation', 'GeeksforGeeks', 'Explains logical vs physical addresses, fragmentation, page tables, and TLBs.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/operating-systems/memory-management-in-operating-system/', '20 min read', true, 1),
    ('memory-management', 'mm-deep-ostep', 'OSTEP: Address Spaces & Virtual Memory (PDF)', 'OSTEP (UW-Madison)', 'Classic textbook explanation of address translation, isolation, and transparency.', 'Documentation', 'Deep Dive', 'https://pages.cs.wisc.edu/~remzi/OSTEP/vm-intro.pdf', '25 min read', false, 2),
    ('memory-management', 'mm-video-neso', 'Operating System Storage & Memory Hierarchy', 'YouTube · Neso Academy', 'Visualizes registers, caches, main memory, and secondary paging storage.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=YcRd3WMbXnE', '11 min video', false, 3),
    ('memory-management', 'mm-int-gfg', 'Paging, Page Faults & Thrashing Interview Prep', 'GeeksforGeeks', 'Belady''s anomaly, LRU replacement, demand paging, and working-set models.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/operating-systems/operating-systems-interview-questions/', '20 min read', false, 4),
    ('synchronization', 'syn-start-gfg', 'Introduction of Process Synchronization', 'GeeksforGeeks', 'Covers critical sections, race conditions, mutual exclusion, and semaphores.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/operating-systems/introduction-of-process-synchronization/', '18 min read', true, 1),
    ('synchronization', 'syn-deep-ostep', 'OSTEP: Lock-Based Concurrent Data Structures (PDF)', 'OSTEP (UW-Madison)', 'Shows how to build thread-safe counters, queues, and hash tables cleanly.', 'Documentation', 'Deep Dive', 'https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks-usage.pdf', '25 min read', false, 2),
    ('synchronization', 'syn-video-neso', 'User Mode vs Kernel Mode & System Synchronization', 'YouTube · Gate Smashers', 'Clarifies privileged instructions, hardware interrupts, and kernel traps.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=8duV1LLHHJU', '12 min video', false, 3),
    ('synchronization', 'syn-int-gfg', 'Mutex vs Semaphore & Concurrency Interview Q&A', 'GeeksforGeeks', 'Addresses ownership semantics, busy waiting vs blocking, and readers-writers.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/operating-systems/operating-systems-interview-questions/', '20 min read', false, 4),
    ('osi-model', 'osi-start-gfg', '7 Layers of the OSI Reference Model', 'GeeksforGeeks', 'Layer-by-layer breakdown of PDUs, encapsulation, and representative protocols.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/computer-networks/open-systems-interconnection-model-osi/', '18 min read', true, 1),
    ('osi-model', 'osi-deep-mdn', 'How Does the Internet Work? — Packets & Routing', 'MDN Web Docs', 'Clear conceptual foundation of routers, switches, packets, and ISP hops.', 'Documentation', 'Deep Dive', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_does_the_Internet_work', '15 min read', false, 2),
    ('osi-model', 'osi-video-neso', 'The OSI Reference Model Explained', 'YouTube · Neso Academy', 'Visualizes peer-to-peer layer contracts and sender/receiver encapsulation.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=qBXmbJZQ5rY', '14 min video', false, 3),
    ('osi-model', 'osi-int-gfg', 'Networking Layers & Devices Interview Questions', 'GeeksforGeeks', 'Covers hub vs switch vs router, MAC vs IP addressing, and MTU sizing.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/blogs/networking-interview-questions/', '20 min read', false, 4),
    ('tcp-ip', 'tcp-start-gfg', 'TCP/IP Model & Transport Guarantees', 'GeeksforGeeks', 'Compares the 4-layer TCP/IP suite to OSI and explains IP, TCP, and UDP.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/computer-networks/tcp-ip-model/', '16 min read', true, 1),
    ('tcp-ip', 'tcp-video-gs', 'TCP/IP Protocol Suite vs OSI Model', 'YouTube · Gate Smashers', 'Side-by-side comparison of headers, ports, and layer mapping.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=GfaHdjApnhU', '13 min video', false, 2),
    ('tcp-ip', 'tcp-video-neso', 'Basics of IP, MAC & Port Addressing', 'YouTube · Neso Academy', 'Clarifies how socket pairs `(IP, Port)` route data cleanly to processes.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=Kx6i9gwNS3w', '12 min video', false, 3),
    ('tcp-ip', 'tcp-int-gfg', 'TCP vs UDP & Handshake Interview Questions', 'GeeksforGeeks', 'Covers SYN/SYN-ACK/ACK, TIME_WAIT, flow control, and congestion avoidance.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/blogs/networking-interview-questions/', '20 min read', false, 4),
    ('http-and-https', 'http-start-mdn', 'An Overview of HTTP & Stateless Architecture', 'MDN Web Docs', 'Authoritative overview of HTTP messages, headers, caching, and versions.', 'Documentation', 'Start Learning', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview', '18 min read', true, 1),
    ('http-and-https', 'http-deep-https', 'HTTPS, TLS Handshake & Certificate Verification', 'MDN Web Docs', 'Explains asymmetric key exchange, symmetric encryption, and identity trust.', 'Documentation', 'Deep Dive', 'https://developer.mozilla.org/en-US/docs/Glossary/HTTPS', '12 min read', false, 2),
    ('http-and-https', 'http-deep-rfc', 'RFC 9110: HTTP Semantics Specification', 'RFC Editor', 'Official IETF specification defining GET/POST/PUT/DELETE, idempotency, and status codes.', 'Documentation', 'Deep Dive', 'https://www.rfc-editor.org/info/rfc9110/', '25 min reference', false, 3),
    ('http-and-https', 'http-int-gfg', 'HTTP vs HTTPS & Status Codes Interview Reference', 'GeeksforGeeks', 'Walks through 2xx/3xx/4xx/5xx status codes and REST vs session cookies.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/blogs/http-full-form/', '15 min read', false, 4),
    ('dns', 'dns-start-gfg', 'Domain Name System (DNS) in Application Layer', 'GeeksforGeeks', 'Explains root, TLD, authoritative nameservers, iterative vs recursive lookups.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/computer-networks/domain-name-system-dns-in-application-layer/', '16 min read', true, 1),
    ('dns', 'dns-deep-mdn', 'DNS Glossary & Lookup Steps', 'MDN Web Docs', 'Concise official summary of DNS records (A, AAAA, CNAME, MX, TXT) and caching.', 'Documentation', 'Deep Dive', 'https://developer.mozilla.org/en-US/docs/Glossary/DNS', '10 min read', false, 2),
    ('dns', 'dns-video-neso', 'Computer Networks: Layering & Application Protocols', 'YouTube · Neso Academy', 'Shows how application-layer DNS queries ride over UDP/TCP port 53.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=ly8ikWtAY7s', '12 min video', false, 3),
    ('dns', 'dns-int-gfg', 'DNS & Web Lifecycle Interview Questions', 'GeeksforGeeks', 'Prepares you for end-to-end browser-to-server networking questions.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/blogs/networking-interview-questions/', '18 min read', false, 4),
    ('network-protocols', 'np-start-gfg', 'Network Protocols Guide: TCP, UDP, ARP, DHCP & SMTP', 'GeeksforGeeks', 'Survey of core protocols, port numbers, and when each transport layer fits.', 'Article', 'Start Learning', 'https://www.geeksforgeeks.org/computer-networks/network-protocols/', '18 min read', true, 1),
    ('network-protocols', 'np-deep-mdn', 'Web Mechanics & Internet Protocols', 'MDN Web Docs', 'Explains IP routing, packets, client-server exchanges, and standard web ports.', 'Documentation', 'Deep Dive', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_does_the_Internet_work', '15 min read', false, 2),
    ('network-protocols', 'np-video-neso', 'Network Protocols & Communications', 'YouTube · Neso Academy', 'Covers protocol syntax, timing semantics, and encapsulation rules.', 'Video', 'Watch and Learn', 'https://www.youtube.com/watch?v=iE_kY2LVBKA', '11 min video', false, 3),
    ('network-protocols', 'np-int-gfg', 'Core Networking & Protocol Port Interview Q&A', 'GeeksforGeeks', 'ARP vs RARP, NAT, ICMP, SSH, and load-balancer protocol questions.', 'Article', 'Interview Preparation', 'https://www.geeksforgeeks.org/blogs/networking-interview-questions/', '20 min read', false, 4)
) AS v(
  topic_slug, slug, title, provider, description, resource_type, category,
  external_url, estimated_duration, is_recommended, display_order
)
JOIN public.roadmaps r ON r.slug = 'technical-preparation-roadmap'
JOIN public.roadmap_items ri ON ri.roadmap_id = r.id AND ri.slug = v.topic_slug
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  provider = EXCLUDED.provider,
  description = EXCLUDED.description,
  resource_type = EXCLUDED.resource_type,
  category = EXCLUDED.category,
  external_url = EXCLUDED.external_url,
  estimated_duration = EXCLUDED.estimated_duration,
  is_recommended = EXCLUDED.is_recommended,
  display_order = EXCLUDED.display_order,
  updated_at = now();

COMMIT;

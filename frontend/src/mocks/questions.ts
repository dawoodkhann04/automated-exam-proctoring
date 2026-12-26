/**
 * ⚠️ MOCK QUESTION BANK — pretend this lives on the server.
 *
 * It includes the correct answers (`correct` = index of the right option).
 * Only examService (our fake "server") reads this file. The exam page only
 * receives questions WITHOUT answers, exactly like the real API will do,
 * so students can't find answers by inspecting the browser.
 */

export interface BankQuestion {
  text: string
  options: string[]
  /** Index into `options` of the correct answer (0 = first). */
  correct: number
  marks: number
}

const q = (text: string, options: string[], correct: number, marks = 2): BankQuestion => ({
  text,
  options,
  correct,
  marks,
})

export const QUESTION_BANK: Record<string, BankQuestion[]> = {
  // Data Structures — Midterm (20 × 2 = 40 marks)
  "exam-ds-mid": [
    q("Which data structure follows First-In, First-Out (FIFO) order?", ["Stack", "Queue", "Binary tree", "Graph"], 1),
    q("Which data structure follows Last-In, First-Out (LIFO) order?", ["Queue", "Linked list", "Stack", "Heap"], 2),
    q("What is the time complexity of accessing an array element by its index?", ["O(1)", "O(log n)", "O(n)", "O(n²)"], 0),
    q("Inserting a node at the head of a singly linked list takes…", ["O(n)", "O(log n)", "O(n log n)", "O(1)"], 3),
    q("An in-order traversal of a binary search tree visits the keys in…", ["Reverse order", "Sorted order", "Level order", "Random order"], 1),
    q("Which of these is NOT a linear data structure?", ["Array", "Stack", "Tree", "Queue"], 2),
    q("Every correct recursive function must have a…", ["Loop", "Base case", "Global variable", "Second parameter"], 1),
    q("Maximum number of nodes in a binary tree of height h (root at height 0)?", ["2ʰ", "2ʰ − 1", "2ʰ⁺¹ − 1", "h²"], 2),
    q("Breadth-first search (BFS) is implemented using a…", ["Queue", "Stack", "Heap", "Hash table"], 0),
    q("Depth-first search (DFS) is naturally implemented using a…", ["Queue", "Stack", "Priority queue", "Array list"], 1),
    q("Searching for a key in a balanced binary search tree takes…", ["O(1)", "O(n)", "O(n log n)", "O(log n)"], 3),
    q("Each node of a doubly linked list stores…", ["One pointer", "Two pointers", "Three pointers", "No pointers"], 1),
    q("What is the postfix form of the expression A + B * C?", ["AB+C*", "ABC*+", "+A*BC", "AB*C+"], 1),
    q("A stack overflow happens when you…", ["Pop from an empty stack", "Push onto a full stack", "Peek at the top", "Sort the stack"], 1),
    q("The main advantage of a circular queue over a simple array queue is that it…", ["Is faster to search", "Reuses empty spaces", "Allows random access", "Needs no front pointer"], 1),
    q("A leaf node in a tree is a node that…", ["Is the root", "Has exactly one child", "Has no children", "Has two children"], 2),
    q("Binary search can only be used on a list that is…", ["Sorted", "Linked", "Circular", "Empty"], 0),
    q("What is the time complexity of binary search?", ["O(n)", "O(log n)", "O(1)", "O(n²)"], 1),
    q("Which abstract data type best supports an \"undo\" feature?", ["Queue", "Set", "Stack", "Graph"], 2),
    q("What is the height of a tree that has only a root node?", ["0", "1", "−1", "Undefined"], 0),
  ],

  // Operating Systems — Quiz 3 (10 × 2 = 20 marks)
  "exam-os-q3": [
    q("Which CPU scheduling algorithm can cause starvation?", ["First-Come First-Served", "Round Robin", "Priority scheduling", "FIFO"], 2),
    q("Round Robin scheduling gives each process a fixed…", ["Priority", "Time quantum", "Memory page", "Semaphore"], 1),
    q("Which of these is NOT one of the four conditions for deadlock?", ["Mutual exclusion", "Hold and wait", "Circular wait", "Preemption"], 3),
    q("The Banker's algorithm is used for deadlock…", ["Avoidance", "Detection", "Recovery", "Prevention by preemption"], 0),
    q("The two atomic operations on a semaphore are…", ["read and write", "lock and fork", "wait and signal", "open and close"], 2),
    q("A solution to the critical-section problem must provide…", ["Mutual exclusion only", "Progress only", "Bounded waiting only", "All of the above"], 3),
    q("During a context switch, the OS saves the process state in its…", ["Page table", "Process Control Block", "Stack segment", "Cache"], 1),
    q("Shortest-Job-First (SJF) scheduling is optimal for minimising…", ["Average waiting time", "CPU utilisation", "Throughput", "Response time for I/O"], 0),
    q("A process in the ready queue is waiting for…", ["I/O to complete", "The CPU", "A signal", "Memory to be freed"], 1),
    q("A mutex is best described as a…", ["Counting semaphore", "Scheduling queue", "Lock that allows one thread at a time", "Type of interrupt"], 2),
  ],

  // Linear Algebra — Quiz 2 (8 × 2 = 16 marks)
  "exam-la-q2": [
    q("What is the determinant of the 3 × 3 identity matrix?", ["0", "1", "3", "9"], 1),
    q("The product AB is defined when…", ["A and B are square", "Columns of A = rows of B", "Rows of A = rows of B", "A and B are the same size"], 1),
    q("The transpose of the transpose of A, (Aᵀ)ᵀ, equals…", ["A", "Aᵀ", "−A", "A⁻¹"], 0),
    q("For square matrices, det(AB) equals…", ["det A + det B", "det A − det B", "det A · det B", "det A / det B"], 2),
    q("A square matrix whose determinant is 0 is called…", ["Symmetric", "Orthogonal", "Diagonal", "Singular"], 3),
    q("What is the rank of a zero matrix?", ["0", "1", "Equal to its rows", "Undefined"], 0),
    q("If det(A) ≠ 0, the system Ax = b has…", ["No solution", "A unique solution", "Infinitely many solutions", "Exactly two solutions"], 1),
    q("The 2 × 2 matrix [[a, b], [c, d]] has an inverse when…", ["a + d ≠ 0", "ab − cd ≠ 0", "ad − bc ≠ 0", "a = d"], 2),
  ],
}

/** Fallback so any exam can be opened in the demo, even without a written bank. */
export function sampleQuestions(count: number, courseName: string, marksEach: number): BankQuestion[] {
  return Array.from({ length: count }, (_, i) =>
    q(
      `Sample question ${i + 1} for ${courseName}. (Placeholder — real questions are added by the examiner.)`,
      ["Option A", "Option B", "Option C", "Option D"],
      i % 4,
      marksEach,
    ),
  )
}

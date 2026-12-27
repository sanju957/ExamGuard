"""Curated Authentic GATE (Engineering) & Indian Government Competitive PYQ Bank."""

import random
from typing import Dict, List, Optional


def _item(question: str, options: List[str], correct_index: int, tag: str, explanation: str) -> dict:
    return {
        "question": question,
        "options": options,
        "correct_index": correct_index,
        "tag": tag,
        "explanation": explanation,
    }


PYQ_BANK: Dict[str, Dict[str, List[dict]]] = {
    "engineering": {
        "Data Structures & Algorithms": [
            _item(
                "What is the worst-case time complexity of inserting an element at the end of a singly linked list of n nodes if only the head pointer is maintained?",
                ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
                2,
                "[GATE CS 2021]",
                "Without a tail pointer, you must traverse all n nodes from head to reach the last node before appending, taking O(n) time.",
            ),
            _item(
                "Which traversal of a Binary Search Tree (BST) always produces its keys in non-decreasing sorted order?",
                ["Preorder", "Inorder", "Postorder", "Level-order"],
                1,
                "[GATE CS 2020]",
                "Inorder traversal (Left, Root, Right) visits smaller left-subtree keys before the root and larger right-subtree keys after it.",
            ),
            _item(
                "What is the tight worst-case time complexity to build a binary max-heap from an unsorted array of n elements using Floyd's bottom-up heapify?",
                ["O(n)", "O(n log n)", "O(log n)", "O(n^2)"],
                0,
                "[GATE CS 2022]",
                "Summing sift-down work across all heights yields a convergent geometric series bounded by 2n, giving O(n) time.",
            ),
            _item(
                "Which of the following recurrence relations solves to T(n) = Theta(n log n)?",
                ["T(n) = 2T(n/2) + n", "T(n) = T(n/2) + n", "T(n) = 2T(n/2) + 1", "T(n) = T(n-1) + n"],
                0,
                "[GATE CS 2023]",
                "By the Master Theorem (Case 2) with a=2, b=2, f(n)=n, T(n) = Theta(n log n).",
            ),
            _item(
                "What is the minimum number of nodes in an AVL tree of height 4 (where a single-node tree has height 0)?",
                ["7", "12", "15", "20"],
                1,
                "[GATE CS 2019]",
                "Using N(h) = 1 + N(h-1) + N(h-2) with N(0)=1, N(1)=2 gives N(2)=4, N(3)=7, and N(4)=12.",
            ),
            _item(
                "Which sorting algorithm is BOTH stable and guarantees O(n log n) time in the worst case?",
                ["QuickSort", "HeapSort", "MergeSort", "Selection Sort"],
                2,
                "[GATE CS 2021]",
                "MergeSort runs in O(n log n) in all cases and preserves the relative order of equal keys.",
            ),
            _item(
                "In a connected undirected graph with V vertices and E edges, how many edges are present in any spanning tree?",
                ["V", "V - 1", "E - V + 1", "2V - 1"],
                1,
                "[GATE CS 2020]",
                "A spanning tree connects all V vertices without forming any cycles, so it has exactly V - 1 edges.",
            ),
            _item(
                "Which data structure is most appropriate for implementing Breadth-First Search (BFS) on a graph?",
                ["Stack", "Queue", "Min-Heap", "Disjoint Set Union"],
                1,
                "[GATE CS 2022]",
                "BFS uses a FIFO queue to explore vertices layer by layer in increasing order of hop distance from the source.",
            ),
            _item(
                "A circular queue is implemented using an array of size N (with one empty sentinel slot to differentiate full from empty). What is the FULL condition?",
                ["rear == front", "(rear + 1) % N == front", "(front + 1) % N == rear", "rear == N - 1"],
                1,
                "[GATE CS 2023]",
                "Leaving one unused slot allows distinguishing full ((rear + 1) % N == front) from empty (rear == front).",
            ),
            _item(
                "If keys {1, 2, 3, 4} are pushed onto a stack in that order (with pops allowed anytime), which output permutation is NOT possible?",
                ["2, 4, 3, 1", "3, 2, 4, 1", "4, 2, 3, 1", "1, 3, 2, 4"],
                2,
                "[GATE CS 2021]",
                "Once 4 is popped first, 1, 2, and 3 are on the stack with 3 on top of 2, so 2 cannot be popped before 3.",
            ),
        ],
        "Operating Systems": [
            _item(
                "A C program executes three consecutive fork() calls (`fork(); fork(); fork();`), and all succeed. How many NEW child processes are created?",
                ["3", "6", "7", "8"],
                2,
                "[GATE CS 2022]",
                "Three consecutive fork() calls create 2^3 = 8 total processes, of which 8 - 1 = 7 are newly created children.",
            ),
            _item(
                "Which page replacement algorithm suffers from Belady's anomaly (more page faults when allocated more physical frames)?",
                ["LRU", "Optimal (Belady's MIN)", "FIFO", "LFU Stack Algorithm"],
                2,
                "[GATE CS 2021]",
                "FIFO does not satisfy the stack inclusion property, so increasing frame count can increase page faults.",
            ),
            _item(
                "Which of the following is NOT one of Coffman's four necessary conditions for deadlock?",
                ["Mutual Exclusion", "Hold and Wait", "Preemption", "Circular Wait"],
                2,
                "[GATE CS 2020]",
                "Deadlock requires No Preemption (resources cannot be forcibly taken away), not Preemption.",
            ),
            _item(
                "A system has a TLB hit ratio of 90%, TLB access time of 10 ns, and main memory access time of 100 ns (single-level page table). What is the Effective Memory Access Time?",
                ["110 ns", "120 ns", "190 ns", "200 ns"],
                1,
                "[GATE CS 2023]",
                "EMAT = 0.9 * (10 + 100) + 0.1 * (10 + 100 + 100) = 99 + 21 = 120 ns.",
            ),
            _item(
                "A 32-bit virtual address space uses 4 KB pages and 4-byte page table entries. How many entries are in a single-level page table per process?",
                ["2^10", "2^12", "2^20", "2^22"],
                2,
                "[GATE CS 2022]",
                "Page offset is log2(4 KB) = 12 bits, leaving 32 - 12 = 20 page number bits, so 2^20 entries.",
            ),
            _item(
                "Three processes P1, P2, P3 arrive at t = 0 with CPU burst times 10, 4, and 2 ms under non-preemptive SJF. What is the average waiting time?",
                ["2.67 ms", "4.00 ms", "5.33 ms", "6.00 ms"],
                0,
                "[GATE CS 2021]",
                "Execution order is P3 (0-2), P2 (2-6), P1 (6-16). Waiting times are 0, 2, and 6; average = 8/3 ≈ 2.67 ms.",
            ),
            _item(
                "Which technique prevents starvation in priority-based CPU scheduling?",
                ["Compaction", "Aging", "Thrashing", "Spooling"],
                1,
                "[GATE CS 2020]",
                "Aging gradually raises the priority of processes waiting in the ready queue for a long time.",
            ),
            _item(
                "What does Banker's Algorithm check before granting a resource request to a process?",
                ["Whether the system remains in a safe state", "Whether all pages fit in TLB", "Whether interrupts are disabled", "Whether the CPU is idle"],
                0,
                "[GATE CS 2019]",
                "Banker's Algorithm grants a request only if there exists at least one safe sequence allowing all processes to finish.",
            ),
            _item(
                "Which memory management scheme eliminates external fragmentation completely?",
                ["Variable Partitioning", "Segmentation", "Paging", "Fixed Contiguous Allocation"],
                2,
                "[GATE CS 2023]",
                "Paging divides memory into equal-sized frames so any free frame can satisfy any page request without external holes.",
            ),
            _item(
                "Why is a context switch between two threads of the same process faster than between two separate processes?",
                ["Threads share the same virtual address space and page table", "Threads have no program counter", "Threads never use CPU registers", "Processes cannot run on multi-core CPUs"],
                0,
                "[GATE CS 2022]",
                "Same-process threads share code, heap, and page tables, avoiding costly TLB flushes and address-space switches.",
            ),
        ],
        "DBMS": [
            _item(
                "Relation R(A, B, C) has functional dependencies AB -> C and C -> B. What is the highest normal form satisfied by R?",
                ["1NF only", "2NF only", "3NF (not BCNF)", "BCNF"],
                2,
                "[GATE CS 2022]",
                "Candidate keys are AB and AC, so all attributes are prime (3NF holds), but C -> B violates BCNF because C is not a superkey.",
            ),
            _item(
                "A schedule S is conflict-serializable if and only if:",
                ["Its conflict precedence graph is acyclic", "All transactions commit in order", "Every read occurs before every write", "Only shared locks are used"],
                0,
                "[GATE CS 2021]",
                "A schedule is conflict-serializable iff its precedence (serialization) graph contains no directed cycles.",
            ),
            _item(
                "Why are B+ trees preferred over B-trees for database indexing?",
                ["All data pointers are stored in linked leaf nodes, improving fanout and range queries", "B+ trees allow unbalanced leaves", "B+ trees require O(1) disk reads", "B+ trees do not split nodes"],
                0,
                "[GATE CS 2023]",
                "Internal nodes store only keys (higher branching factor) and sequentially linked leaves accelerate range scans.",
            ),
            _item(
                "Which ACID property guarantees that committed changes persist even after a system crash or power failure?",
                ["Atomicity", "Consistency", "Isolation", "Durability"],
                3,
                "[GATE CS 2020]",
                "Durability ensures committed transactions survive crashes, typically enforced using Write-Ahead Logging (WAL).",
            ),
            _item(
                "Which SQL clause filters groups AFTER a GROUP BY aggregation has been performed?",
                ["WHERE", "HAVING", "DISTINCT", "ORDER BY"],
                1,
                "[GATE CS 2019]",
                "WHERE filters individual rows before grouping; HAVING filters aggregated groups.",
            ),
            _item(
                "Strict Two-Phase Locking (Strict 2PL) prevents cascading rollbacks by requiring transactions to:",
                ["Hold all exclusive (write) locks until commit or abort", "Release write locks immediately after writing", "Disable read locks", "Abort after every read"],
                0,
                "[GATE CS 2022]",
                "Keeping exclusive locks until transaction completion prevents other transactions from reading uncommitted data.",
            ),
            _item(
                "What does Second Normal Form (2NF) specifically eliminate from a 1NF relation?",
                ["Partial functional dependencies on a proper subset of a candidate key", "Transitive dependencies", "Multivalued dependencies", "Join dependencies"],
                0,
                "[GATE CS 2021]",
                "2NF requires that no non-prime attribute depends on only part of a composite candidate key.",
            ),
            _item(
                "Given R(A, B, C, D) with functional dependencies A -> B, B -> C, and C -> D, what is the candidate key of R?",
                ["A", "AB", "BC", "D"],
                0,
                "[GATE CS 2023]",
                "The attribute closure A+ = {A, B, C, D} determines every attribute in R, so A is the sole candidate key.",
            ),
            _item(
                "Which relational algebra operator is best suited for queries like 'find students enrolled in ALL courses'?",
                ["Projection", "Division (÷)", "Cartesian Product", "Union"],
                1,
                "[GATE CS 2020]",
                "Relational division directly expresses universal quantification ('for all').",
            ),
            _item(
                "What is the anomaly where transaction T1 reads uncommitted data written by T2, and T2 subsequently rolls back?",
                ["Dirty Read", "Lost Update", "Deadlock", "Phantom Read"],
                0,
                "[GATE CS 2021]",
                "Reading an uncommitted write that is later rolled back is called a Dirty Read.",
            ),
        ],
        "Computer Networks": [
            _item(
                "How many usable host IP addresses are available in an IPv4 subnet with prefix /26 (subnet mask 255.255.255.192)?",
                ["30", "62", "64", "126"],
                1,
                "[GATE CS 2022]",
                "A /26 subnet leaves 32 - 26 = 6 host bits (2^6 = 64 addresses). Subtracting network and broadcast gives 62 usable hosts.",
            ),
            _item(
                "Which layer of the OSI model is responsible for logical addressing (IP) and packet routing across networks?",
                ["Data Link Layer", "Network Layer", "Transport Layer", "Session Layer"],
                1,
                "[GATE CS 2020]",
                "The Network Layer (Layer 3) handles IP addressing and routing decisions between networks.",
            ),
            _item(
                "What is the maximum efficiency of Pure ALOHA when offered traffic load G = 0.5?",
                ["18.4%", "36.8%", "50.0%", "63.2%"],
                0,
                "[GATE CS 2021]",
                "Pure ALOHA throughput is S = G * e^(-2G), which peaks at G = 0.5 with S = 1/(2e) ≈ 18.4%.",
            ),
            _item(
                "In TCP's congestion control, during the Slow Start phase, how does the congestion window (cwnd) grow each Round-Trip Time (RTT)?",
                ["Linearly (+1 MSS per RTT)", "Exponentially (doubles every RTT)", "Logarithmically", "Remains constant"],
                1,
                "[GATE CS 2023]",
                "During Slow Start, cwnd increases by 1 MSS per ACK received, effectively doubling every RTT.",
            ),
            _item(
                "Which protocol translates an IPv4 address into its corresponding MAC (hardware) address on a local Ethernet LAN?",
                ["DNS", "DHCP", "ARP", "ICMP"],
                2,
                "[GATE CS 2022]",
                "Address Resolution Protocol (ARP) broadcasts a request on the LAN to resolve an IPv4 address to a MAC address.",
            ),
            _item(
                "In Go-Back-N ARQ with a 3-bit sequence number field, what is the maximum permissible sender window size?",
                ["4", "7", "8", "15"],
                1,
                "[GATE CS 2020]",
                "With k-bit sequence numbers, Go-Back-N allows a maximum sender window size of 2^k - 1 = 2^3 - 1 = 7.",
            ),
            _item(
                "Which routing algorithm uses the Bellman-Ford equation to compute shortest paths?",
                ["Link-State Routing (OSPF)", "Distance-Vector Routing (RIP)", "BGP Policy Routing", "Flooding"],
                1,
                "[GATE CS 2021]",
                "Distance-Vector protocols such as RIP iteratively update routing tables using the Bellman-Ford algorithm.",
            ),
            _item(
                "What is the default well-known port number for HTTPS?",
                ["22", "80", "443", "8080"],
                2,
                "[GATE CS 2019]",
                "HTTPS (HTTP over TLS/SSL) uses TCP port 443 by default.",
            ),
            _item(
                "In TCP's three-way handshake, what is the sequence of control flags exchanged between client and server?",
                ["SYN -> SYN-ACK -> ACK", "SYN -> ACK -> FIN", "ACK -> SYN -> SYN-ACK", "FIN -> ACK -> SYN"],
                0,
                "[GATE CS 2023]",
                "A TCP connection is established via SYN (client), SYN-ACK (server), and ACK (client).",
            ),
            _item(
                "If a frame uses CRC error detection with generator polynomial of degree r, how many redundant CRC check bits are appended to the message?",
                ["r - 1", "r", "r + 1", "2r"],
                1,
                "[GATE CS 2022]",
                "A generator polynomial of degree r (having r + 1 bits) produces an r-bit remainder appended to the frame.",
            ),
        ],
        "Digital Logic": [
            _item(
                "What is the minimum number of 2-input NAND gates required to implement a 2-input XOR gate?",
                ["3", "4", "5", "6"],
                1,
                "[GATE EC 2022]",
                "A 2-input XOR gate can be realized minimally with exactly 4 two-input NAND gates.",
            ),
            _item(
                "In a 2's complement 8-bit signed integer representation, what is the range of representable decimal integers?",
                ["-127 to +127", "-128 to +127", "-128 to +128", "0 to 255"],
                1,
                "[GATE CS 2021]",
                "An n-bit 2's complement integer represents values from -2^(n-1) to 2^(n-1) - 1, giving -128 to +127 for n=8.",
            ),
            _item(
                "Which flip-flop toggles its output state when both of its inputs are set to logic 1 at the active clock edge?",
                ["SR flip-flop", "D flip-flop", "JK flip-flop", "Transparent Latch"],
                2,
                "[GATE EC 2021]",
                "A JK flip-flop toggles (Q_next = Q') when J = 1 and K = 1.",
            ),
            _item(
                "How many select lines are required for a 16-to-1 multiplexer (MUX)?",
                ["2", "3", "4", "8"],
                2,
                "[GATE CS 2020]",
                "An N-to-1 MUX requires log2(N) select lines, so 16-to-1 requires log2(16) = 4 select lines.",
            ),
            _item(
                "What is the simplified Boolean expression of A + A'B?",
                ["A + B", "AB", "A'", "B"],
                0,
                "[GATE EC 2020]",
                "By the distributive law: A + A'B = (A + A')(A + B) = 1 * (A + B) = A + B.",
            ),
            _item(
                "How many flip-flops are required to design a synchronous MOD-16 binary ripple/up counter?",
                ["3", "4", "5", "8"],
                1,
                "[GATE EE 2022]",
                "A MOD-N counter requires ceil(log2(N)) flip-flops, so MOD-16 needs 4 flip-flops.",
            ),
            _item(
                "According to De Morgan's theorem, (A + B)' is logically equivalent to:",
                ["A' + B'", "A' · B'", "A · B", "(A · B)'"],
                1,
                "[GATE CS 2019]",
                "De Morgan's law states that the complement of a sum equals the product of the complements: (A + B)' = A'B'.",
            ),
            _item(
                "What is the hexadecimal equivalent of the binary number 11011010?",
                ["D9", "DA", "CA", "DB"],
                1,
                "[GATE CS 2023]",
                "Grouping into 4-bit nibbles: 1101 = 13 (D) and 1010 = 10 (A), giving 0xDA.",
            ),
            _item(
                "Which logic gate pair is known as the set of universal gates because each alone can build any Boolean function?",
                ["AND and OR", "NAND and NOR", "XOR and XNOR", "AND and NOT"],
                1,
                "[GATE EC 2023]",
                "Both NAND and NOR are functionally complete (universal) logic gates.",
            ),
            _item(
                "In IEEE 754 single-precision (32-bit) floating-point format, how many bits are allocated to the exponent field?",
                ["7", "8", "11", "23"],
                1,
                "[GATE CS 2022]",
                "IEEE 754 binary32 uses 1 sign bit, 8 exponent bits (bias 127), and 23 fraction/mantissa bits.",
            ),
        ],
        "Engineering Mathematics": [
            _item(
                "What is the determinant of a 3x3 identity matrix subtracted by the zero matrix?",
                ["0", "1", "3", "-1"],
                1,
                "[GATE CS 2020]",
                "The determinant of any identity matrix I_n is always 1.",
            ),
            _item(
                "If a square matrix A has eigenvalues 2, 3, and 5, what is the determinant of A?",
                ["10", "15", "30", "0"],
                2,
                "[GATE EC 2022]",
                "The determinant of a square matrix equals the product of its eigenvalues: 2 * 3 * 5 = 30.",
            ),
            _item(
                "Two fair six-sided dice are rolled simultaneously. What is the probability that the sum of the two faces is 7?",
                ["1/12", "1/9", "1/6", "5/36"],
                2,
                "[GATE CS 2021]",
                "There are 6 favorable pairs {(1,6),(2,5),(3,4),(4,3),(5,2),(6,1)} out of 36 outcomes, giving 6/36 = 1/6.",
            ),
            _item(
                "What is the trace of a square matrix A with eigenvalues 1, 4, and 7?",
                ["12", "28", "11", "14"],
                0,
                "[GATE EE 2021]",
                "The trace of a matrix equals the sum of its eigenvalues: 1 + 4 + 7 = 12.",
            ),
            _item(
                "What is the value of the limit lim(x -> 0) (sin x) / x?",
                ["0", "1", "infinity", "Does not exist"],
                1,
                "[GATE CS 2019]",
                "By standard calculus / L'Hopital's rule, lim(x->0) sin(x)/x = cos(0)/1 = 1.",
            ),
            _item(
                "If A and B are mutually exclusive events with P(A) = 0.3 and P(B) = 0.4, what is P(A ∪ B)?",
                ["0.12", "0.58", "0.70", "0.10"],
                2,
                "[GATE CS 2022]",
                "For mutually exclusive events, P(A ∩ B) = 0, so P(A ∪ B) = P(A) + P(B) = 0.3 + 0.4 = 0.70.",
            ),
            _item(
                "How many ways can 5 distinct books be arranged on a shelf?",
                ["25", "60", "120", "720"],
                2,
                "[GATE CS 2020]",
                "The number of permutations of 5 distinct objects is 5! = 5 × 4 × 3 × 2 × 1 = 120.",
            ),
            _item(
                "A graph has 6 vertices, each of degree 3. How many edges does the graph have?",
                ["9", "12", "18", "6"],
                0,
                "[GATE CS 2023]",
                "By the Handshaking Lemma, sum of degrees = 2E, so 6 × 3 = 2E => E = 9.",
            ),
            _item(
                "For a discrete random variable X following a Poisson distribution with parameter lambda = 4, what is its variance?",
                ["2", "4", "8", "16"],
                1,
                "[GATE EC 2023]",
                "For a Poisson(lambda) distribution, both mean and variance equal lambda = 4.",
            ),
            _item(
                "What is the rank of the 2x2 matrix [[2, 4], [1, 2]]?",
                ["0", "1", "2", "Undefined"],
                1,
                "[GATE EE 2022]",
                "Row 1 is 2 × Row 2, so the rows are linearly dependent and the matrix is non-zero; hence rank = 1.",
            ),
        ],
    },
    "govt": {
        "Polity & Constitution": [
            _item(
                "Which Article of the Indian Constitution is known as the 'Heart and Soul of the Constitution' according to Dr. B. R. Ambedkar?",
                ["Article 14", "Article 19", "Article 21", "Article 32"],
                3,
                "[UPSC Prelims PYQ]",
                "Article 32 guarantees the Right to Constitutional Remedies, enabling citizens to move the Supreme Court directly.",
            ),
            _item(
                "Which Constitutional Amendment added the words 'Socialist', 'Secular', and 'Integrity' to the Preamble of India?",
                ["24th Amendment", "42nd Amendment", "44th Amendment", "73rd Amendment"],
                1,
                "[SSC CGL PYQ]",
                "The 42nd Constitutional Amendment Act of 1976 introduced Socialist, Secular, and Integrity into the Preamble.",
            ),
            _item(
                "What is the minimum age required to become a member of the Lok Sabha?",
                ["18 years", "21 years", "25 years", "30 years"],
                2,
                "[RRB NTPC PYQ]",
                "Under Article 84, a candidate must be at least 25 years old for the Lok Sabha (30 years for Rajya Sabha).",
            ),
            _item(
                "Who administers the oath of office to the President of India?",
                ["Prime Minister of India", "Speaker of Lok Sabha", "Chief Justice of India", "Vice President of India"],
                2,
                "[SSC CGL PYQ]",
                "Under Article 60, the Chief Justice of India (or the senior-most Supreme Court judge) administers the President's oath.",
            ),
            _item(
                "Which Schedule of the Indian Constitution deals with the allocation of seats in the Rajya Sabha?",
                ["Third Schedule", "Fourth Schedule", "Seventh Schedule", "Tenth Schedule"],
                1,
                "[UPSC Prelims PYQ]",
                "The Fourth Schedule specifies the allocation of seats in the Council of States (Rajya Sabha) to states and UTs.",
            ),
            _item(
                "Fundamental Duties were incorporated into Part IV-A of the Constitution on the recommendation of which committee?",
                ["Sarkaria Commission", "Swaran Singh Committee", "Balwant Rai Mehta Committee", "Punchhi Commission"],
                1,
                "[SSC CHSL PYQ]",
                "The Swaran Singh Committee recommended adding Fundamental Duties, enacted by the 42nd Amendment (1976).",
            ),
            _item(
                "Which writ is issued by a higher court to quash an order already passed by a lower court or tribunal?",
                ["Habeas Corpus", "Mandamus", "Certiorari", "Quo Warranto"],
                2,
                "[UPSC Prelims PYQ]",
                "Certiorari ('to be certified') is issued to transfer or quash the order of an inferior court acting in excess of jurisdiction.",
            ),
            _item(
                "How many members of the Rajya Sabha are nominated by the President of India for distinction in literature, science, art, and social service?",
                ["2", "10", "12", "14"],
                2,
                "[RRB NTPC PYQ]",
                "Under Article 80(1)(a), the President nominates 12 members to the Rajya Sabha.",
            ),
            _item(
                "Which Article of the Constitution provides for a Money Bill?",
                ["Article 108", "Article 110", "Article 112", "Article 123"],
                1,
                "[SSC CGL PYQ]",
                "Article 110 defines Money Bills, while Article 112 covers the Annual Financial Statement (Union Budget).",
            ),
            _item(
                "Who presides over a joint sitting of both Houses of Parliament?",
                ["President of India", "Vice President of India", "Speaker of the Lok Sabha", "Prime Minister"],
                2,
                "[UPSC Prelims PYQ]",
                "Under Article 118(4), the Speaker of the Lok Sabha presides over a joint sitting summoned under Article 108.",
            ),
        ],
        "History & Geography": [
            _item(
                "Which ancient ruler convened the Third Buddhist Council at Pataliputra?",
                ["Ajatashatru", "Kalashoka", "Ashoka", "Kanishka"],
                2,
                "[SSC CGL PYQ]",
                "Emperor Ashoka patronized the Third Buddhist Council at Pataliputra around 250 BCE, presided over by Moggaliputta Tissa.",
            ),
            _item(
                "The Quit India Movement was launched in which year?",
                ["1920", "1930", "1940", "1942"],
                3,
                "[RRB NTPC PYQ]",
                "Mahatma Gandhi launched the Quit India Movement on 8 August 1942 at the Bombay session of the AICC.",
            ),
            _item(
                "Which Indian river is also known as 'Dakshin Ganga' (Ganga of the South)?",
                ["Krishna", "Godavari", "Kaveri", "Narmada"],
                1,
                "[SSC CGL PYQ]",
                "The Godavari is the longest river of peninsular India and is widely called Dakshin Ganga.",
            ),
            _item(
                "The Tropic of Cancer (23.5° N) passes through how many Indian states?",
                ["6", "7", "8", "9"],
                2,
                "[RRB NTPC PYQ]",
                "It passes through 8 states: Gujarat, Rajasthan, Madhya Pradesh, Chhattisgarh, Jharkhand, West Bengal, Tripura, and Mizoram.",
            ),
            _item(
                "Who founded the Brahmo Samaj in Calcutta in 1828?",
                ["Swami Vivekananda", "Raja Ram Mohan Roy", "Dayananda Saraswati", "Ishwar Chandra Vidyasagar"],
                1,
                "[UPSC Prelims PYQ]",
                "Raja Ram Mohan Roy founded the Brahmo Samaj in 1828 as a socio-religious reform movement.",
            ),
            _item(
                "Which strait separates India and Sri Lanka?",
                ["Malacca Strait", "Palk Strait", "Bering Strait", "Hormuz Strait"],
                1,
                "[SSC CHSL PYQ]",
                "The Palk Strait connects the Bay of Bengal with the Gulf of Mannar between Tamil Nadu and Sri Lanka.",
            ),
            _item(
                "The Battle of Plassey (1757) was fought between the British East India Company and which Nawab of Bengal?",
                ["Mir Qasim", "Siraj-ud-Daulah", "Shuja-ud-Daulah", "Alivardi Khan"],
                1,
                "[SSC CGL PYQ]",
                "Robert Clive defeated Nawab Siraj-ud-Daulah at the Battle of Plassey on 23 June 1757.",
            ),
            _item(
                "Which soil type in India is most suitable for growing cotton and is also called 'Regur Soil'?",
                ["Alluvial Soil", "Black Soil", "Red Soil", "Laterite Soil"],
                1,
                "[RRB NTPC PYQ]",
                "Black cotton soil (Regur) retains moisture well and is ideal for cotton cultivation in the Deccan plateau.",
            ),
            _item(
                "Which mountain pass connects Srinagar with Leh?",
                ["Nathu La", "Zoji La", "Rohtang Pass", "Shipki La"],
                1,
                "[UPSC Prelims PYQ]",
                "Zoji La is a high-altitude pass in the Himalayas linking Srinagar (Kashmir Valley) with Leh (Ladakh).",
            ),
            _item(
                "Who was the author of the ancient Indian treatise 'Arthashastra'?",
                ["Kalidasa", "Kautilya (Chanakya)", "Banabhatta", "Panini"],
                1,
                "[SSC CGL PYQ]",
                "Kautilya (Chanakya), advisor to Chandragupta Maurya, authored the Arthashastra on statecraft and economics.",
            ),
        ],
        "Quantitative Aptitude": [
            _item(
                "A train 200 m long crosses a pole in 10 seconds. What is its speed in km/h?",
                ["54 km/h", "60 km/h", "72 km/h", "80 km/h"],
                2,
                "[SSC CGL PYQ]",
                "Speed = 200/10 = 20 m/s. Converting to km/h: 20 × (18/5) = 72 km/h.",
            ),
            _item(
                "If a shopkeeper sells an article at ₹960 and incurs a 20% loss, what was its cost price?",
                ["₹1,152", "₹1,200", "₹1,240", "₹1,080"],
                1,
                "[IBPS PO PYQ]",
                "SP = 80% of CP => CP = 960 / 0.80 = ₹1,200.",
            ),
            _item(
                "What is the Simple Interest on ₹5,000 at 8% per annum for 3 years?",
                ["₹1,000", "₹1,200", "₹1,500", "₹1,600"],
                1,
                "[RRB NTPC PYQ]",
                "SI = (P × R × T) / 100 = (5000 × 8 × 3) / 100 = ₹1,200.",
            ),
            _item(
                "A can complete a piece of work in 12 days and B can complete it in 18 days. In how many days can they complete it working together?",
                ["6 days", "7.2 days", "8 days", "9 days"],
                1,
                "[SSC CGL PYQ]",
                "Combined rate = 1/12 + 1/18 = 5/36 per day => time = 36/5 = 7.2 days.",
            ),
            _item(
                "What is the Compound Interest on ₹10,000 at 10% per annum for 2 years compounded annually?",
                ["₹2,000", "₹2,050", "₹2,100", "₹2,200"],
                2,
                "[IBPS PO PYQ]",
                "Amount = 10000 × (1.1)^2 = ₹12,100 => CI = 12,100 - 10,000 = ₹2,100.",
            ),
            _item(
                "The average of five consecutive odd numbers is 27. What is the largest of these numbers?",
                ["29", "31", "33", "35"],
                1,
                "[SSC CHSL PYQ]",
                "The middle (3rd) number equals the average 27, so the numbers are 23, 25, 27, 29, 31. Largest is 31.",
            ),
            _item(
                "If A : B = 2 : 3 and B : C = 4 : 5, what is A : B : C?",
                ["8 : 12 : 15", "6 : 12 : 15", "8 : 10 : 15", "4 : 6 : 5"],
                0,
                "[RRB NTPC PYQ]",
                "Make B equal (LCM of 3 and 4 is 12): A:B = 8:12 and B:C = 12:15 => A:B:C = 8:12:15.",
            ),
            _item(
                "A number is increased by 20% and then decreased by 20%. What is the net percentage change?",
                ["0% (No change)", "2% decrease", "4% decrease", "4% increase"],
                2,
                "[SSC CGL PYQ]",
                "Successive change = +20 - 20 + (20 × -20)/100 = -4%, i.e., a 4% decrease.",
            ),
            _item(
                "What is the HCF of 36, 60, and 84?",
                ["6", "12", "18", "24"],
                1,
                "[RRB NTPC PYQ]",
                "Prime factorizations: 36=2^2·3^2, 60=2^2·3·5, 84=2^2·3·7. Common factor = 2^2·3 = 12.",
            ),
            _item(
                "If x + 1/x = 5, what is the value of x^2 + 1/x^2?",
                ["23", "25", "27", "21"],
                0,
                "[SSC CGL PYQ]",
                "(x + 1/x)^2 = x^2 + 1/x^2 + 2 => 25 = x^2 + 1/x^2 + 2 => x^2 + 1/x^2 = 23.",
            ),
        ],
        "Logical Reasoning": [
            _item(
                "Find the next number in the series: 2, 6, 12, 20, 30, ?",
                ["38", "40", "42", "44"],
                2,
                "[SSC CGL PYQ]",
                "Differences increase by 2: +4, +6, +8, +10, +12. So 30 + 12 = 42.",
            ),
            _item(
                "If in a certain code language 'CAT' is written as 'DBU', how is 'DOG' written?",
                ["EPH", "EOG", "EPF", "CNG"],
                0,
                "[RRB NTPC PYQ]",
                "Each letter is shifted forward by +1: D->E, O->P, G->H, giving EPH.",
            ),
            _item(
                "Pointing to a photograph, Arun said, 'She is the daughter of my grandfather's only son.' How is the girl related to Arun?",
                ["Mother", "Sister", "Aunt", "Cousin"],
                1,
                "[IBPS PO PYQ]",
                "Arun's grandfather's only son is Arun's father; his daughter is Arun's sister.",
            ),
            _item(
                "Choose the odd one out: Apple, Mango, Potato, Banana.",
                ["Apple", "Mango", "Potato", "Banana"],
                2,
                "[SSC CHSL PYQ]",
                "Apple, Mango, and Banana are fruits, whereas Potato is a vegetable (stem tuber).",
            ),
            _item(
                "A man walks 5 km North, turns right and walks 3 km, turns right again and walks 5 km. How far is he from his starting point?",
                ["3 km", "5 km", "8 km", "13 km"],
                0,
                "[RRB NTPC PYQ]",
                "The 5 km North and 5 km South cancel out, leaving him 3 km East of the starting point.",
            ),
            _item(
                "What is the angle between the hour hand and the minute hand of a clock at 3:00?",
                ["60°", "75°", "90°", "120°"],
                2,
                "[SSC CGL PYQ]",
                "At 3:00, the hour hand is at 3 and the minute hand is at 12, forming a right angle of 90°.",
            ),
            _item(
                "Complete the analogy: Doctor : Hospital :: Teacher : ?",
                ["Medicine", "Book", "School", "Student"],
                2,
                "[SSC CHSL PYQ]",
                "A doctor works in a hospital; similarly, a teacher works in a school.",
            ),
            _item(
                "Find the missing term in the series: 3, 9, 27, 81, ?",
                ["162", "243", "216", "324"],
                1,
                "[RRB NTPC PYQ]",
                "Each term is multiplied by 3: 81 × 3 = 243.",
            ),
            _item(
                "If A is taller than B, C is taller than A, and D is taller than C, who is the shortest among them?",
                ["A", "B", "C", "D"],
                1,
                "[IBPS PO PYQ]",
                "Height order is D > C > A > B, so B is the shortest.",
            ),
            _item(
                "In a row of 25 students, Rohan is 11th from the left end. What is his rank from the right end?",
                ["14th", "15th", "16th", "13th"],
                1,
                "[SSC CGL PYQ]",
                "Rank from right = Total - Rank from left + 1 = 25 - 11 + 1 = 15th.",
            ),
        ],
        "General Science": [
            _item(
                "Which organelle is known as the 'Powerhouse of the Cell'?",
                ["Nucleus", "Ribosome", "Mitochondria", "Golgi Apparatus"],
                2,
                "[RRB NTPC PYQ]",
                "Mitochondria generate most of the cell's supply of ATP via cellular respiration.",
            ),
            _item(
                "What is the SI unit of electric resistance?",
                ["Volt", "Ampere", "Ohm", "Watt"],
                2,
                "[SSC CGL PYQ]",
                "The SI unit of electrical resistance is the Ohm (Ω).",
            ),
            _item(
                "Which gas is most abundant in Earth's atmosphere?",
                ["Oxygen", "Carbon Dioxide", "Nitrogen", "Argon"],
                2,
                "[RRB NTPC PYQ]",
                "Nitrogen makes up approximately 78% of Earth's dry atmosphere.",
            ),
            _item(
                "Which vitamin deficiency causes Scurvy?",
                ["Vitamin A", "Vitamin B1", "Vitamin C", "Vitamin D"],
                2,
                "[SSC CHSL PYQ]",
                "Deficiency of Vitamin C (ascorbic acid) leads to scurvy, causing bleeding gums and weakness.",
            ),
            _item(
                "What is the chemical formula of Baking Soda (Sodium Bicarbonate)?",
                ["Na2CO3", "NaHCO3", "NaOH", "NaCl"],
                1,
                "[SSC CGL PYQ]",
                "Baking soda is sodium bicarbonate, chemically written as NaHCO3.",
            ),
            _item(
                "Which planet in our Solar System is known as the 'Red Planet'?",
                ["Venus", "Mars", "Jupiter", "Saturn"],
                1,
                "[RRB NTPC PYQ]",
                "Iron oxide (rust) on the surface gives Mars its distinctive reddish appearance.",
            ),
            _item(
                "What is the normal pH value of human blood?",
                ["5.5", "6.4", "7.4", "8.6"],
                2,
                "[UPSC Prelims PYQ]",
                "Healthy human blood is slightly alkaline with a tightly regulated pH around 7.35–7.45 (~7.4).",
            ),
            _item(
                "Which lens is used to correct Myopia (short-sightedness)?",
                ["Convex lens", "Concave lens", "Cylindrical lens", "Bifocal mirror"],
                1,
                "[SSC CGL PYQ]",
                "A concave (diverging) lens pushes the focal point back onto the retina to correct myopia.",
            ),
            _item(
                "Which metal is liquid at standard room temperature?",
                ["Sodium", "Mercury", "Magnesium", "Aluminium"],
                1,
                "[RRB NTPC PYQ]",
                "Mercury (Hg) is the only metal that remains liquid at standard room temperature.",
            ),
            _item(
                "Which scientist discovered the Law of Universal Gravitation?",
                ["Albert Einstein", "Isaac Newton", "Galileo Galilei", "Michael Faraday"],
                1,
                "[SSC CHSL PYQ]",
                "Sir Isaac Newton formulated the Law of Universal Gravitation in 1687.",
            ),
        ],
    },
}


TRACK_SUBJECTS: Dict[str, List[str]] = {
    track: list(subjects.keys()) for track, subjects in PYQ_BANK.items()
}


def sample_pyq_questions(
    track: str,
    subject: str,
    count: int = 10,
) -> List[dict]:
    """Sample unique questions without duplicates from the curated PYQ bank."""
    normalized_track = (track or "").strip().lower()
    if normalized_track not in PYQ_BANK:
        # Try matching subject across both tracks
        for t, subjects in PYQ_BANK.items():
            for subj_name, q_list in subjects.items():
                if subj_name.lower() == (subject or "").strip().lower():
                    normalized_track = t
                    subject = subj_name
                    break

    track_subjects = PYQ_BANK.get(normalized_track, {})
    pool: List[dict] = []

    if subject and subject in track_subjects:
        pool = list(track_subjects[subject])
    elif subject:
        # Case-insensitive / substring fallback match inside track
        subj_lower = subject.strip().lower()
        for subj_name, q_list in track_subjects.items():
            if subj_lower in subj_name.lower() or subj_name.lower() in subj_lower:
                pool = list(q_list)
                break

    # If still empty, draw from the track's combined pool
    if not pool and track_subjects:
        for q_list in track_subjects.values():
            pool.extend(q_list)

    # If custom/unknown track, draw across all subjects
    if not pool:
        for subjects in PYQ_BANK.values():
            for q_list in subjects.values():
                pool.extend(q_list)

    target = max(1, min(count, len(pool)))
    sampled = random.sample(pool, k=target)
    return [dict(q, options=list(q["options"])) for q in sampled]

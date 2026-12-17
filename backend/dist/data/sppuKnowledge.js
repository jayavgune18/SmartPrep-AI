"use strict";
// ============================================================
// src/data/sppuKnowledge.ts — Topic-Accurate SPPU Syllabus Knowledge
// Powers accurate offline/fallback answers & enriches Tutor/Notes structure.
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildStructuredTutorFallback = exports.findTopicKnowledge = void 0;
const CURATED_KNOWLEDGE = [
    {
        match: /servlet|doget|dopost/i,
        subject: "Web Technology",
        definition: "A **Java Servlet** is a server-side Java component managed by a Web Container (e.g., Apache Tomcat) that handles HTTP requests and dynamically generates responses (`HTML`, `JSON`, `XML`). Its lifecycle is strictly controlled by three methods: `init()`, `service()`, and `destroy()`.",
        workingPoints: [
            "**1. Loading & Instantiation:** The Web Container loads the Servlet `.class` file and creates a single instance using the no-arg constructor.",
            "**2. Initialization (`init(ServletConfig config)`):** Executed **only once** at startup to allocate database pools and read `web.xml` init parameters.",
            "**3. Request Handling (`service(req, res)`):** Invoked on a separate thread for **every request**, dispatching HTTP `GET` to `doGet()` and `POST` to `doPost()`.",
            "**4. Destruction (`destroy()`):** Called **only once** before unloading the servlet so database connections and file handles are closed cleanly.",
        ],
        codeOrFormulaTitle: "Servlet Lifecycle Skeleton (Java)",
        codeLang: "java",
        codeOrFormula: `public class StudentServlet extends HttpServlet {
  public void init() throws ServletException {
    // Runs once: initialize DB connection pool
  }
  protected void doGet(HttpServletRequest req, HttpServletResponse res)
      throws IOException {
    res.setContentType("text/html");
    res.getWriter().println("<h1>SPPU SmartPrep</h1>");
  }
  public void destroy() {
    // Runs once: release resources
  }
}`,
        comparisonHeaders: ["Feature", "doGet() Method", "doPost() Method"],
        comparisonRows: [
            ["Data Visibility", "Appended to URL query string (visible)", "Sent inside HTTP request body (hidden)"],
            ["Data Size Limit", "Limited (~2–8 KB URL cap)", "Unlimited payload capacity"],
            ["Idempotency", "Idempotent & cacheable", "Non-idempotent (modifies server state)"],
            ["Security", "Unsafe for passwords/tokens", "Preferred for login & form submissions"],
        ],
        advantages: [
            "Platform-independent Java execution with thread-based concurrency (low memory per request).",
            "Persistent lifecycle (`init()` runs once), avoiding CGI process-spawning overhead.",
            "Seamless access to Session Tracking (`HttpSession`, Cookies) and JDBC APIs.",
        ],
        disadvantages: [
            "Embedding large HTML markup inside `PrintWriter.println()` reduces maintainability compared to JSP.",
            "Requires a Servlet Container (Tomcat/Jetty) and JVM runtime.",
        ],
        realWorldExample: "Enterprise banking login portals and university exam form submission APIs use `doPost()` for encrypted credentials and `HttpSession` tracking across pages.",
        vivaQuestions: [
            { q: "How many times is `init()` called in a Servlet's lifetime?", a: "Exactly once when the Servlet instance is initialized by the Web Container." },
            { q: "Why is `doPost()` preferred over `doGet()` for login forms?", a: "`doPost()` sends credentials in the HTTP message body instead of exposing them in the URL." },
        ],
    },
    {
        match: /normaliz|1nf|2nf|3nf|bcnf/i,
        subject: "Database Management Systems (DBMS)",
        definition: "**Normalization** is the systematic process of decomposing relational database tables to eliminate **data redundancy** and prevent **insertion, update, and deletion anomalies** using Functional Dependencies (`X -> Y`).",
        workingPoints: [
            "**1NF (First Normal Form):** Every attribute holds only **atomic (indivisible)** values with no repeating groups.",
            "**2NF (Second Normal Form):** Must be in `1NF` and contain **no Partial Functional Dependency** (no non-prime attribute depends on a proper subset of a composite key).",
            "**3NF (Third Normal Form):** Must be in `2NF` and contain **no Transitive Dependency** (`A -> B` and `B -> C` where `B` is non-prime).",
            "**BCNF (Boyce-Codd Normal Form):** For every non-trivial dependency `X -> Y`, `X` must be a **Superkey**.",
        ],
        codeOrFormulaTitle: "Decomposition Example (Student-Course Schema)",
        codeLang: "sql",
        codeOrFormula: `-- Unnormalized: Student(PRN, Name, CourseID, CourseName, Instructor)
-- Decomposed into 3NF / BCNF:
CREATE TABLE Student (PRN VARCHAR(12) PRIMARY KEY, Name VARCHAR(80));
CREATE TABLE Course  (CourseID VARCHAR(10) PRIMARY KEY, CourseName VARCHAR(80), Instructor VARCHAR(60));
CREATE TABLE Enrolls (PRN VARCHAR(12), CourseID VARCHAR(10), PRIMARY KEY (PRN, CourseID));`,
        comparisonHeaders: ["Normal Form", "Condition Removed", "Mathematical Rule"],
        comparisonRows: [
            ["1NF", "Multi-valued / nested attributes", "Atomic domain values only"],
            ["2NF", "Partial dependency", "Non-prime depends on full Candidate Key"],
            ["3NF", "Transitive dependency", "LHS is Superkey OR RHS is Prime attribute"],
            ["BCNF", "Overlapping candidate key anomalies", "LHS X must ALWAYS be a Superkey"],
        ],
        advantages: [
            "Eliminates duplicate storage and prevents inconsistent updates across tables.",
            "Guarantees lossless-join decomposition and preserves data integrity.",
        ],
        disadvantages: [
            "Excessive normalization increases multi-table `JOIN` overhead during read-heavy queries.",
            "Analytic OLAP workloads sometimes require intentional denormalization.",
        ],
        realWorldExample: "University ERP databases separate `Students`, `Subjects`, and `Marks` into BCNF relations so renaming a subject updates just one row without anomaly.",
        vivaQuestions: [
            { q: "Every BCNF table is in 3NF, but is every 3NF table in BCNF?", a: "No. A 3NF table fails BCNF if a non-superkey determines a prime attribute." },
            { q: "What are the three database anomalies?", a: "Insertion anomaly, Update anomaly, and Deletion anomaly." },
        ],
    },
    {
        match: /thermodynamics|sfee|first law|second law|rankine/i,
        subject: "Thermodynamics (Mechanical)",
        definition: "The **First Law of Thermodynamics** states that energy is conserved (`δQ = dE + δW`), while the **Steady Flow Energy Equation (SFEE)** applies energy conservation to open control volumes such as steam nozzles, turbines, and compressors.",
        workingPoints: [
            "**Open System Control Volume:** Mass crosses system boundaries at steady rate `ṁ` (`kg/s`) with constant fluid properties at any fixed point.",
            "**Total Energy Entering = Total Energy Leaving:** Sums flow work (`PV`), internal energy (`u`), kinetic energy (`V²/2`), potential energy (`gZ`), and heat added (`q`).",
            "**Turbine Application:** Neglecting `ΔKE` and `ΔPE` and assuming adiabatic flow (`q = 0`), shaft work output simplifies to `w_T = h₁ - h₂`.",
            "**Nozzle Application:** With `w = 0` and `q = 0`, exit velocity is `V₂ = √(2000(h₁ - h₂) + V₁²)` (with `h` in `kJ/kg`).",
        ],
        codeOrFormulaTitle: "Steady Flow Energy Equation (Unit Mass Basis)",
        codeLang: "text",
        codeOrFormula: `h1 + (V1^2 / 2000) + (g * Z1 / 1000) + q = h2 + (V2^2 / 2000) + (g * Z2 / 1000) + w
where:
  h = u + P*v  (Specific Enthalpy in kJ/kg)
  V = Velocity (m/s),  Z = Elevation (m)
  q = Heat transfer (kJ/kg),  w = Shaft work (kJ/kg)`,
        comparisonHeaders: ["Device", "Assumptions Made", "Simplified SFEE Result"],
        comparisonRows: [
            ["Steam Nozzle", "q = 0, w = 0, ΔPE = 0", "V₂ = √(2000·(h₁ - h₂) + V₁²)"],
            ["Steam Turbine", "q = 0, ΔKE ≈ 0, ΔPE = 0", "w_T = h₁ - h₂ (Positive work out)"],
            ["Compressor", "q = 0, ΔKE ≈ 0, ΔPE = 0", "w_C = -(h₂ - h₁) (Work input)"],
            ["Boiler / Condenser", "w = 0, ΔKE ≈ 0, ΔPE = 0", "q = h₂ - h₁"],
        ],
        advantages: [
            "Unified analytical framework for turbines, boilers, compressors, heat exchangers, and nozzles.",
            "Uses tabulated enthalpy `h` directly from Steam Tables & Mollier Charts.",
        ],
        disadvantages: [
            "Steady-flow assumptions do not directly hold during transient startup/shutdown without accumulation terms.",
        ],
        realWorldExample: "Thermal power plants apply SFEE across boiler, turbine, condenser, and feed pump stages to compute Rankine cycle efficiency.",
        vivaQuestions: [
            { q: "Why is `2000` in the denominator of `V² / 2000`?", a: "To convert kinetic energy from J/kg (`m²/s²`) into `kJ/kg` to match enthalpy `h`." },
            { q: "What is enthalpy?", a: "Enthalpy `h = u + Pv` represents internal energy plus flow work required to push fluid across a boundary." },
        ],
    },
    {
        match: /pcm|sampling|delta modulation|nyquist/i,
        subject: "Digital Communication (E&TC)",
        definition: "**Pulse Code Modulation (PCM)** converts a continuous analog signal `x(t)` into a noise-immune binary bitstream through three core operations: **Sampling**, **Quantization**, and **Binary Encoding**.",
        workingPoints: [
            "**1. Anti-Aliasing LPF & Sampling:** Filters frequencies above `f_m` and samples at Nyquist rate `f_s ≥ 2f_m` to avoid aliasing.",
            "**2. Uniform / Non-Uniform Quantization:** Maps continuous sample amplitudes to `L = 2ⁿ` discrete levels; introduces quantization noise `N_q = Δ² / 12`.",
            "**3. Binary Encoding:** Converts each quantized level into an `n`-bit binary word (`Bit Rate R_b = n · f_s`).",
            "**4. Regenerative Repeaters:** Reconstruct clean binary pulses along noisy channels, eliminating noise accumulation.",
        ],
        codeOrFormulaTitle: "Key PCM & Nyquist Equations",
        codeLang: "text",
        codeOrFormula: `Nyquist Sampling Rate:   f_s >= 2 * f_m   (Ts <= 1 / 2f_m)
Quantization Levels:     L = 2^n
Step Size (Delta):       Delta = (V_max - V_min) / L
Signal-to-Quant-Noise:   SQNR_dB = 1.76 + 6.02 * n   (for full-scale sine wave)
Bit Rate & Min BW:       R_b = n * f_s bps,   BW_min = R_b / 2 = (n * f_s) / 2 Hz`,
        comparisonHeaders: ["Parameter", "PCM", "Delta Modulation (DM)"],
        comparisonRows: [
            ["Bits per Sample", "`n` bits (4, 8, or 16 bits)", "Only `1` bit per sample"],
            ["Transmission Bandwidth", "High (`n · f_s / 2`)", "Lower than PCM"],
            ["Distortion Types", "Quantization Noise", "Slope Overload & Granular Noise"],
            ["Hardware Complexity", "Higher (ADC + Encoder)", "Simple (1-bit comparator + integrator)"],
        ],
        advantages: [
            "Superior noise immunity via regenerative repeaters over long distances.",
            "Supports digital encryption, TDM multiplexing, and error-correcting codes.",
        ],
        disadvantages: [
            "Requires significantly wider channel bandwidth (`n` times PAM bandwidth).",
        ],
        realWorldExample: "Digital telephony (`64 kbps` G.711 PCM at `f_s = 8 kHz`, `n = 8 bits/sample`) and studio digital audio CDs (`44.1 kHz`, `16-bit`).",
        vivaQuestions: [
            { q: "What happens if `f_s < 2f_m`?", a: "Spectral overlap (**aliasing**) occurs, causing irreversible signal distortion at the receiver LPF." },
            { q: "How does companding improve PCM?", a: "Non-uniform quantization (A-law / μ-law) boosts SNR for weak voice signals without increasing bit rate." },
        ],
    },
    {
        match: /a\*|astar|heuristic|minimax|alpha beta/i,
        subject: "Artificial Intelligence",
        definition: "**A* Search Algorithm** is a best-first informed search strategy that guarantees an **optimal, complete shortest path** by minimizing the evaluation function `f(n) = g(n) + h(n)`.",
        workingPoints: [
            "**`g(n)` (Actual Path Cost):** Exact accumulated cost from the start node `s` to current node `n`.",
            "**`h(n)` (Heuristic Estimate):** Estimated cost from `n` to the goal node (must be **admissible**: `h(n) ≤ h*(n)`).",
            "**OPEN List (Priority Queue):** Holds discovered frontier nodes ordered by lowest `f(n)`.",
            "**CLOSED Set:** Tracks already-expanded nodes to avoid redundant cycles and re-expansions.",
        ],
        codeOrFormulaTitle: "A* Evaluation Function & Optimality Conditions",
        codeLang: "text",
        codeOrFormula: `f(n) = g(n) + h(n)

Admissibility:  0 <= h(n) <= h*(n)   (Never overestimates true remaining cost)
Consistency:    h(n) <= c(n, n') + h(n')  (Triangle inequality; implies admissibility)`,
        comparisonHeaders: ["Algorithm", "Evaluation Function", "Optimality", "Time Complexity"],
        comparisonRows: [
            ["Greedy Best-First", "`f(n) = h(n)`", "Not optimal", "O(b^m)"],
            ["Uniform Cost (Dijkstra)", "`f(n) = g(n)`", "Optimal", "O(b^(1 + C*/ε))"],
            ["A* Search", "`f(n) = g(n) + h(n)`", "Optimal (if h admissible)", "Exponential in worst case, much pruned"],
        ],
        advantages: [
            "Finds the optimal minimum-cost path while expanding far fewer nodes than Dijkstra/BFS.",
            "Flexible domain heuristics (Manhattan, Euclidean distances).",
        ],
        disadvantages: [
            "High space complexity `O(b^d)` since all generated frontier nodes remain in memory (`OPEN` + `CLOSED`).",
        ],
        realWorldExample: "GPS navigation route planners (Google Maps), autonomous robotics pathfinding, and game AI NPC movement.",
        vivaQuestions: [
            { q: "What happens if `h(n) = 0` for all nodes in A*?", a: "A* behaves identically to Uniform Cost Search (Dijkstra's algorithm)." },
            { q: "What happens if `h(n)` overestimates `h*(n)`?", a: "A* loses optimality and may return a suboptimal path faster." },
        ],
    },
];
/**
 * Find matching SPPU knowledge entry for a topic/question.
 */
const findTopicKnowledge = (query) => {
    const clean = (query || "").trim();
    if (!clean)
        return null;
    return CURATED_KNOWLEDGE.find((entry) => entry.match.test(clean)) ?? null;
};
exports.findTopicKnowledge = findTopicKnowledge;
/**
 * Build a clean, exam-structured Markdown response for AI Exam Tutor fallback
 * or enrichment.
 */
const buildStructuredTutorFallback = (message, subject, answerMode, sourcesCount) => {
    const matched = (0, exports.findTopicKnowledge)(message);
    if (matched) {
        if (answerMode === "concise") {
            return (`### Quick SPPU Exam Answer (${matched.subject})\n\n` +
                `#### 1. Definition\n${matched.definition}\n\n` +
                `#### 2. Key Technical Points\n` +
                matched.workingPoints.slice(0, 3).map((p) => `- ${p}`).join("\n") +
                `\n\n#### 3. Quick Formula / Code\n\`\`\`${matched.codeLang}\n${matched.codeOrFormula}\n\`\`\`\n\n` +
                `> **Examiner Tip:** Include a neat labeled block diagram and 1 real-world example to secure full 4/4 marks.`);
        }
        const tableHeader = `| ${matched.comparisonHeaders.join(" | ")} |`;
        const tableSep = `| ${matched.comparisonHeaders.map(() => "---").join(" | ")} |`;
        const tableRows = matched.comparisonRows.map((r) => `| ${r.join(" | ")} |`).join("\n");
        return (`### SPPU 8-Mark Exam Answer: ${matched.subject}\n\n` +
            `#### 1. Standard Definition (1–2 Marks)\n${matched.definition}\n\n` +
            `#### 2. Technical Architecture & Working (3 Marks)\n` +
            matched.workingPoints.map((p) => `- ${p}`).join("\n") +
            `\n\n#### 3. ${matched.codeOrFormulaTitle}\n\`\`\`${matched.codeLang}\n${matched.codeOrFormula}\n\`\`\`\n\n` +
            `#### 4. Key Comparison Table (2 Marks)\n${tableHeader}\n${tableSep}\n${tableRows}\n\n` +
            `#### 5. Real-World Application & Viva Tip\n` +
            `- **Application:** ${matched.realWorldExample}\n` +
            `- **Viva Q:** *${matched.vivaQuestions[0].q}* → ${matched.vivaQuestions[0].a}` +
            (sourcesCount > 0 ? `\n\n> **PYQ Grounding:** Matched ${sourcesCount} relevant SPPU past paper excerpts (shown below).` : ""));
    }
    // Dynamic structured fallback for any general SPPU engineering topic
    return (`### SPPU Structured Exam Guide (${subject})\n\n` +
        `**Topic:** ${message}\n\n` +
        `#### 1. Direct Definition (1–2 Marks)\n` +
        `- State the standard textbook definition of **${message}** in 2–3 crisp lines, highlighting key physical/computational principles.\n\n` +
        `#### 2. Architecture / Working Principle (3 Marks)\n` +
        `- **Step 1 — Input & Boundary Conditions:** Define initial assumptions, inputs, and constraints.\n` +
        `- **Step 2 — Core Mechanism:** Explain internal transformation stages, lifecycle, or mathematical derivation step-by-step.\n` +
        `- **Step 3 — Output & Performance Trade-offs:** State output behavior, efficiency, or complexity.\n\n` +
        `#### 3. SPPU 8-Mark Scoring Blueprint\n` +
        `| Exam Section | Target Content | Marks Weight |\n` +
        `| --- | --- | --- |\n` +
        `| Definition & Concept | Standard IEEE/SPPU terminology | 1.5 Marks |\n` +
        `| Labeled Block Diagram | Neat diagram with inputs, blocks & arrows | 2.5 Marks |\n` +
        `| Working / Derivation / Code | 4–5 numbered points + syntax/formula | 2.5 Marks |\n` +
        `| Merits, Demerits & Example | Real-world use case & comparison | 1.5 Marks |\n\n` +
        `> **Pro Exam Tip:** Draw the labeled block diagram first before writing long paragraphs — SPPU evaluators allocate up to 3 marks directly to neat diagrams.`);
};
exports.buildStructuredTutorFallback = buildStructuredTutorFallback;

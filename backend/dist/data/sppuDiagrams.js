"use strict";
// ============================================================
// src/data/sppuDiagrams.ts — Textbook-Accurate SPPU Engineering Diagrams
// Structured diagram definitions rendered into crisp vector SVGs.
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractDiagramFromNotes = exports.getDiagramForTopic = void 0;
const CURATED_DIAGRAMS = [
    {
        match: /servlet|doget|dopost|jsp/i,
        diagram: {
            title: "Java Servlet Life Cycle & Container Flow",
            layout: "flowchart",
            caption: "SPPU Exam Diagram: Servlet Container calls init(), service(), and destroy() with HTTP Request/Response flow.",
            nodes: [
                { id: "n1", label: "Client Browser", sublabel: "HTTP GET / POST", tier: "input" },
                { id: "n2", label: "Web Container", sublabel: "Tomcat / Load & Instantiate", tier: "control" },
                { id: "n3", label: "init(ServletConfig)", sublabel: "Called Once at Startup", tier: "process" },
                { id: "n4", label: "service(req, res)", sublabel: "Dispatches doGet / doPost", tier: "process" },
                { id: "n5", label: "destroy()", sublabel: "Cleanup & GC on Shutdown", tier: "output" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "HTTP Req" },
                { from: "n2", to: "n3", label: "1. Initialize" },
                { from: "n3", to: "n4", label: "2. Ready Pool" },
                { from: "n4", to: "n1", label: "HTML/JSON Resp", dashed: true },
                { from: "n4", to: "n5", label: "3. Unload" },
            ],
        },
    },
    {
        match: /ajax|xmlhttprequest|xhr/i,
        diagram: {
            title: "AJAX Asynchronous Request-Response Architecture",
            layout: "architecture",
            caption: "SPPU Exam Diagram: XMLHttpRequest decouples browser UI updates from blocking server round-trips.",
            nodes: [
                { id: "n1", label: "Browser DOM / UI", sublabel: "User Event (onclick / input)", tier: "input" },
                { id: "n2", label: "JavaScript + XHR", sublabel: "readyState 0 → 4 Engine", tier: "control" },
                { id: "n3", label: "Web Server / API", sublabel: "Servlet / PHP / NodeJS", tier: "process" },
                { id: "n4", label: "Partial DOM Update", sublabel: "JSON / XML Callback Render", tier: "output" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "JS Call" },
                { from: "n2", to: "n3", label: "Async HTTP Req" },
                { from: "n3", to: "n2", label: "JSON / XML (200 OK)", dashed: true },
                { from: "n2", to: "n4", label: "Update Section Only" },
            ],
        },
    },
    {
        match: /mvc|struts/i,
        diagram: {
            title: "MVC & Struts 2 Framework Request Flow",
            layout: "architecture",
            caption: "SPPU Exam Diagram: FilterDispatcher routes requests through Interceptors, Action, ValueStack, and View.",
            nodes: [
                { id: "n1", label: "Client Request", sublabel: "Browser HTTP Action", tier: "input" },
                { id: "n2", label: "FilterDispatcher", sublabel: "Front Controller", tier: "control" },
                { id: "n3", label: "Interceptors Stack", sublabel: "Validation, Auth, Logging", tier: "process" },
                { id: "n4", label: "Action + Model", sublabel: "Business Logic & DB", tier: "storage" },
                { id: "n5", label: "JSP / View Result", sublabel: "OGNL ValueStack Render", tier: "output" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "HTTP" },
                { from: "n2", to: "n3", label: "Invoke" },
                { from: "n3", to: "n4", label: "execute()" },
                { from: "n4", to: "n5", label: "SUCCESS / ERROR" },
                { from: "n5", to: "n1", label: "HTML Response", dashed: true },
            ],
        },
    },
    {
        match: /normaliz|1nf|2nf|3nf|bcnf/i,
        diagram: {
            title: "Database Normalization Progression (1NF → BCNF)",
            layout: "layers",
            caption: "SPPU Exam Diagram: Progressive elimination of redundancy, partial, and transitive dependencies.",
            nodes: [
                { id: "n1", label: "Unnormalized Form (UNF)", sublabel: "Repeating groups & multi-valued attributes", tier: "input" },
                { id: "n2", label: "First Normal Form (1NF)", sublabel: "Atomic values only, unique primary key", tier: "process" },
                { id: "n3", label: "Second Normal Form (2NF)", sublabel: "1NF + No Partial Functional Dependency", tier: "process" },
                { id: "n4", label: "Third Normal Form (3NF)", sublabel: "2NF + No Transitive Dependency (A → B → C)", tier: "storage" },
                { id: "n5", label: "Boyce-Codd Normal Form (BCNF)", sublabel: "Every determinant X → Y has X as Superkey", tier: "output" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "Remove Repeating Groups" },
                { from: "n2", to: "n3", label: "Remove Partial Dependency" },
                { from: "n3", to: "n4", label: "Remove Transitive Dependency" },
                { from: "n4", to: "n5", label: "Enforce Superkey Determinant" },
            ],
        },
    },
    {
        match: /acid|transaction|concurrency|2pl|deadlock/i,
        diagram: {
            title: "DBMS Transaction State Transition Diagram",
            layout: "cycle",
            caption: "SPPU Exam Diagram: Standard 5-state transaction lifecycle ensuring ACID durability & rollback safety.",
            nodes: [
                { id: "n1", label: "Active State", sublabel: "Read / Write Ops Executing", tier: "input" },
                { id: "n2", label: "Partially Committed", sublabel: "Final Statement Executed", tier: "control" },
                { id: "n3", label: "Committed", sublabel: "Changes Flushed to Disk", tier: "output" },
                { id: "n4", label: "Failed State", sublabel: "Hardware / Logic Fault", tier: "storage" },
                { id: "n5", label: "Aborted", sublabel: "Rollback & Restore Log", tier: "process" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "End Read/Write" },
                { from: "n2", to: "n3", label: "Commit Log" },
                { from: "n1", to: "n4", label: "Error", dashed: true },
                { from: "n2", to: "n4", label: "Crash", dashed: true },
                { from: "n4", to: "n5", label: "Rollback" },
            ],
        },
    },
    {
        match: /osi|tcp\/ip|network model/i,
        diagram: {
            title: "OSI 7-Layer Reference Model & Data Encapsulation",
            layout: "layers",
            caption: "SPPU Exam Diagram: Top-down encapsulation from Application Data down to Physical Bits.",
            nodes: [
                { id: "n1", label: "7. Application • 6. Presentation • 5. Session", sublabel: "Data (HTTP, FTP, DNS, SSL/TLS)", tier: "input" },
                { id: "n2", label: "4. Transport Layer", sublabel: "Segments / Datagrams (TCP, UDP, Ports)", tier: "control" },
                { id: "n3", label: "3. Network Layer", sublabel: "Packets (IPv4/IPv6, Routing, ICMP)", tier: "process" },
                { id: "n4", label: "2. Data Link Layer", sublabel: "Frames (MAC Address, CRC, Switching)", tier: "storage" },
                { id: "n5", label: "1. Physical Layer", sublabel: "Bits & Signals (Cables, Fiber, RF)", tier: "output" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "Add TCP/UDP Header" },
                { from: "n2", to: "n3", label: "Add IP Header" },
                { from: "n3", to: "n4", label: "Add MAC Header + FCS" },
                { from: "n4", to: "n5", label: "Line Coding" },
            ],
        },
    },
    {
        match: /a\*|astar|heuristic|minimax|alpha beta/i,
        diagram: {
            title: "A* Informed Search Evaluation Loop f(n) = g(n) + h(n)",
            layout: "flowchart",
            caption: "SPPU Exam Diagram: Priority Queue (OPEN list) expands node with minimum f(n) until Goal is reached.",
            nodes: [
                { id: "n1", label: "Start Node s", sublabel: "Push s to OPEN (g=0, f=h(s))", tier: "input" },
                { id: "n2", label: "Pop Min f(n)", sublabel: "Select lowest g(n)+h(n) from OPEN", tier: "control" },
                { id: "n3", label: "Goal Check", sublabel: "Is n == Goal? Return Path", tier: "output" },
                { id: "n4", label: "Expand Successors", sublabel: "Compute g'(m) & Update Parents", tier: "process" },
                { id: "n5", label: "CLOSED Set", sublabel: "Mark n visited, loop to OPEN", tier: "storage" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "Init Queue" },
                { from: "n2", to: "n3", label: "Evaluate" },
                { from: "n3", to: "n4", label: "Not Goal" },
                { from: "n4", to: "n5", label: "Update f(m)" },
                { from: "n5", to: "n2", label: "Next Best", dashed: true },
            ],
        },
    },
    {
        match: /mapreduce|hadoop|hdfs|spark|big data/i,
        diagram: {
            title: "Hadoop MapReduce Distributed Execution Pipeline",
            layout: "flowchart",
            caption: "SPPU Exam Diagram: Input Splits → Map → Shuffle & Sort → Reduce → HDFS Output.",
            nodes: [
                { id: "n1", label: "HDFS Input Splits", sublabel: "64MB/128MB Blocks", tier: "input" },
                { id: "n2", label: "Mapper Tasks", sublabel: "map(k1, v1) → list(k2, v2)", tier: "process" },
                { id: "n3", label: "Shuffle & Sort", sublabel: "Partitioner & Key Grouping", tier: "control" },
                { id: "n4", label: "Reducer Tasks", sublabel: "reduce(k2, list(v2)) → (k3, v3)", tier: "storage" },
                { id: "n5", label: "HDFS Output", sublabel: "Replicated part-r-00000", tier: "output" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "RecordReader" },
                { from: "n2", to: "n3", label: "Intermediate Pairs" },
                { from: "n3", to: "n4", label: "Sorted Keys" },
                { from: "n4", to: "n5", label: "Write Output" },
            ],
        },
    },
    {
        match: /thermodynamics|sfee|rankine|carnot|entropy/i,
        diagram: {
            title: "Steady Flow Energy & Steam Power Cycle Block Diagram",
            layout: "cycle",
            caption: "SPPU Exam Diagram: Boiler → Turbine → Condenser → Feed Pump closed thermodynamic energy loop.",
            nodes: [
                { id: "n1", label: "Boiler (Steam Gen)", sublabel: "Isobaric Heat Addition Q_in", tier: "input" },
                { id: "n2", label: "Steam Turbine", sublabel: "Isentropic Expansion W_T", tier: "process" },
                { id: "n3", label: "Condenser", sublabel: "Isobaric Heat Rejection Q_out", tier: "storage" },
                { id: "n4", label: "Feed Water Pump", sublabel: "Isentropic Compression W_P", tier: "control" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "Superheated Steam" },
                { from: "n2", to: "n3", label: "Exhaust Vapor" },
                { from: "n3", to: "n4", label: "Saturated Liquid" },
                { from: "n4", to: "n1", label: "High-P Water" },
            ],
        },
    },
    {
        match: /pcm|sampling|delta modulation|bpsk|qpsk/i,
        diagram: {
            title: "Pulse Code Modulation (PCM) Transmitter & Receiver",
            layout: "flowchart",
            caption: "SPPU Exam Diagram: Anti-Aliasing LPF → Sampler → Quantizer → Encoder → Channel → Decoder.",
            nodes: [
                { id: "n1", label: "Analog Input x(t)", sublabel: "Bandlimited LPF (f_m)", tier: "input" },
                { id: "n2", label: "Sampler", sublabel: "f_s ≥ 2·f_m (Nyquist)", tier: "control" },
                { id: "n3", label: "Quantizer", sublabel: "L = 2^n Discrete Levels", tier: "process" },
                { id: "n4", label: "Binary Encoder", sublabel: "n-bit PCM Bitstream", tier: "storage" },
                { id: "n5", label: "Regen + Decoder", sublabel: "LPF Reconstruction x̂(t)", tier: "output" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "LPF" },
                { from: "n2", to: "n3", label: "PAM Samples" },
                { from: "n3", to: "n4", label: "Quantized Levels" },
                { from: "n4", to: "n5", label: "Noisy Channel" },
            ],
        },
    },
    {
        match: /8051|microcontroller|timer|interrupt/i,
        diagram: {
            title: "8051 Microcontroller Internal Block Architecture",
            layout: "architecture",
            caption: "SPPU Exam Diagram: 8-bit CPU, 4KB ROM, 128B RAM, Timers T0/T1, UART & 4 I/O Ports on Internal Bus.",
            nodes: [
                { id: "n1", label: "8-Bit CPU + ALU", sublabel: "Accumulator, B, PSW, PC, DPTR", tier: "control" },
                { id: "n2", label: "Memory Subsystem", sublabel: "4KB ROM + 128B Internal RAM", tier: "storage" },
                { id: "n3", label: "Timers & Interrupts", sublabel: "Timer 0 / Timer 1 + 5 Vectors", tier: "process" },
                { id: "n4", label: "I/O Ports & UART", sublabel: "Ports P0–P3 + TXD / RXD", tier: "output" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "Address/Data Bus" },
                { from: "n1", to: "n3", label: "Clock / ISR" },
                { from: "n3", to: "n4", label: "Control Signals" },
                { from: "n2", to: "n4", label: "SFR Bus", dashed: true },
            ],
        },
    },
    {
        match: /transformer|oc and sc|three phase/i,
        diagram: {
            title: "Single-Phase Transformer Equivalent Circuit Flow",
            layout: "flowchart",
            caption: "SPPU Exam Diagram: Primary Supply → Winding R1/X1 → Core (R0 || Xm) → Ideal N1:N2 → Load.",
            nodes: [
                { id: "n1", label: "AC Supply V1", sublabel: "Primary Input Voltage", tier: "input" },
                { id: "n2", label: "Primary Impedance", sublabel: "R1 + jX1 Copper & Leakage", tier: "process" },
                { id: "n3", label: "Core Magnetizing Branch", sublabel: "R0 (Core Loss) || Xm (Flux Φ)", tier: "control" },
                { id: "n4", label: "Ideal Transformer", sublabel: "Turns Ratio E1/E2 = N1/N2", tier: "storage" },
                { id: "n5", label: "Secondary Load Z_L", sublabel: "R2 + jX2 Output V2, I2", tier: "output" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "I1" },
                { from: "n2", to: "n3", label: "I0 (No-Load)" },
                { from: "n3", to: "n4", label: "Mutual Flux Φ" },
                { from: "n4", to: "n5", label: "I2 Output" },
            ],
        },
    },
    {
        match: /concrete|mix design|levelling|contouring|surveying/i,
        diagram: {
            title: "IS 10262 Concrete Mix Design / Civil Execution Procedure",
            layout: "flowchart",
            caption: "SPPU Exam Diagram: Stepwise standard procedure for target mean strength and trial mix verification.",
            nodes: [
                { id: "n1", label: "Target Strength f'ck", sublabel: "f'ck = fck + 1.65 × S", tier: "input" },
                { id: "n2", label: "Water-Cement Ratio", sublabel: "Select w/c from Durability Table", tier: "control" },
                { id: "n3", label: "Water & Cement Mass", sublabel: "Slump & Max Aggregate Size", tier: "process" },
                { id: "n4", label: "Coarse & Fine Agg.", sublabel: "Zone Factor & Absolute Volume", tier: "storage" },
                { id: "n5", label: "Trial Mix & Cube Test", sublabel: "7-Day & 28-Day Compression", tier: "output" },
            ],
            edges: [
                { from: "n1", to: "n2", label: "Strength Curve" },
                { from: "n2", to: "n3", label: "C = W / (w/c)" },
                { from: "n3", to: "n4", label: "Mix Proportion" },
                { from: "n4", to: "n5", label: "Slump & Cubes" },
            ],
        },
    },
];
/**
 * Find a textbook-accurate curated diagram for a topic, or synthesize a structured
 * engineering diagram matching the topic dynamically.
 */
const getDiagramForTopic = (topic) => {
    const cleanTopic = topic.trim();
    const matched = CURATED_DIAGRAMS.find((entry) => entry.match.test(cleanTopic));
    if (matched)
        return matched.diagram;
    const shortTitle = cleanTopic.replace(/\([^)]*\)/g, "").trim().slice(0, 48);
    return {
        title: `${shortTitle} — System Architecture & Workflow`,
        layout: "flowchart",
        caption: `SPPU 8-Mark Exam Diagram: Input stage, core ${shortTitle} mechanism, control/verification, and output.`,
        nodes: [
            { id: "n1", label: "Input / Initial State", sublabel: "Parameters & Assumptions", tier: "input" },
            { id: "n2", label: `${shortTitle}`, sublabel: "Core Principle & Formulation", tier: "process" },
            { id: "n3", label: "Control / Constraints", sublabel: "Boundary Rules & Trade-offs", tier: "control" },
            { id: "n4", label: "Final Output / Result", sublabel: "Verified Application Output", tier: "output" },
        ],
        edges: [
            { from: "n1", to: "n2", label: "Feed" },
            { from: "n2", to: "n3", label: "Evaluate" },
            { from: "n3", to: "n4", label: "Produce" },
            { from: "n4", to: "n2", label: "Feedback", dashed: true },
        ],
    };
};
exports.getDiagramForTopic = getDiagramForTopic;
/**
 * Attempt to parse a ```sppu-diagram JSON block out of Markdown notes text.
 * Returns both the cleaned markdown (without raw JSON block) and parsed diagram.
 */
const extractDiagramFromNotes = (markdown, fallbackTopic) => {
    const blockRegex = /```sppu-diagram\s*([\s\S]*?)```/i;
    const match = markdown.match(blockRegex);
    if (match && match[1]) {
        try {
            const parsed = JSON.parse(match[1].trim());
            if (parsed.title &&
                Array.isArray(parsed.nodes) &&
                parsed.nodes.length >= 2 &&
                Array.isArray(parsed.edges)) {
                const validLayout = parsed.layout === "layers" ||
                    parsed.layout === "cycle" ||
                    parsed.layout === "architecture"
                    ? parsed.layout
                    : "flowchart";
                return {
                    cleanMarkdown: markdown.replace(blockRegex, "").trim(),
                    diagram: {
                        title: parsed.title,
                        layout: validLayout,
                        caption: parsed.caption,
                        nodes: parsed.nodes.slice(0, 7),
                        edges: parsed.edges.slice(0, 10),
                    },
                };
            }
        }
        catch {
            // Malformed JSON block falls back cleanly to curated/synthesized diagram
        }
    }
    return {
        cleanMarkdown: markdown.replace(blockRegex, "").trim(),
        diagram: (0, exports.getDiagramForTopic)(fallbackTopic),
    };
};
exports.extractDiagramFromNotes = extractDiagramFromNotes;

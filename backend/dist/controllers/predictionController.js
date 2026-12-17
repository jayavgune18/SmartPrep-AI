"use strict";
// ============================================================
// src/controllers/predictionController.ts  — Predictions (TypeScript + Redis)
// ============================================================
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPrediction = void 0;
const QuestionPaper_1 = __importDefault(require("../models/QuestionPaper"));
const memoryStore_1 = require("../data/memoryStore");
const db_1 = require("../config/db");
const cacheService_1 = require("../services/cacheService");
const env_1 = require("../config/env");
const paperController_1 = require("./paperController");
const DEFAULT_PREDICTIONS = {
    "web technology": {
        veryHigh: [
            "Servlet Life Cycle & doGet vs doPost",
            "Session Tracking (Cookies vs URL Rewriting)",
            "AJAX Fundamentals & XMLHttpRequest",
            "MVC & Struts Architecture",
            "PHP Arrays & MySQL Connectivity",
            "NodeJS Event Loop & Non-blocking I/O",
        ],
        high: [
            "XML & DTD (Internal vs External)",
            "JSP Life Cycle & Implicit Objects",
            "WSDL and SOAP Architecture",
            "Ruby Language Arrays & Rails Framework",
            "EJB Container & Enterprise Architecture",
        ],
        medium: [
            "WAP & WML Components",
            "ASP.NET Framework Overview",
            "C# vs Java Features",
            "Struts Interceptors",
        ],
    },
    dbms: {
        veryHigh: [
            "Normalization (1NF, 2NF, 3NF, BCNF)",
            "ER Diagram Design & Mapping Constraints",
            "ACID Properties & Transaction States",
            "Concurrency Control & Two-Phase Locking (2PL)",
        ],
        high: [
            "Deadlock Prevention & Detection Algorithms",
            "Relational Algebra (Select, Project, Join)",
            "Functional Dependency & Lossless Decomposition",
            "B-Tree and B+ Tree Indexing",
        ],
        medium: [
            "Tuple Relational Calculus",
            "SQL Subqueries & Views",
            "Shadow Paging Recovery",
        ],
    },
    "artificial intelligence": {
        veryHigh: [
            "A* Search Algorithm with Heuristic f(n) = g(n) + h(n)",
            "Minimax Algorithm with Alpha-Beta Pruning",
            "Knowledge Representation using First Order Logic",
            "Wumpus World PEAS Description",
        ],
        high: [
            "Heuristic Search Techniques (Greedy Best-First)",
            "Expert Systems Architecture",
            "Unification Algorithm in FOL",
        ],
        medium: [
            "Hill Climbing Local Optima",
            "Constraint Satisfaction Problems",
            "Semantic Networks",
        ],
    },
    dsbda: {
        veryHigh: [
            "Data Preprocessing & Data Cleaning Steps",
            "Hadoop Architecture (HDFS & MapReduce)",
            "5 V's of Big Data",
            "Data Visualization with Matplotlib & Pandas",
        ],
        high: [
            "NumPy Array Operations",
            "Linear and Logistic Regression",
            "Data Transformation & Normalization",
        ],
        medium: [
            "Outlier Detection Techniques",
            "Pig Latin vs HiveQL",
            "NoSQL Database Types",
        ],
    },
    "computer networks": {
        veryHigh: [
            "OSI 7 Layers vs TCP/IP Reference Model",
            "Distance Vector Routing vs Link State Routing",
            "Congestion Control: Leaky Bucket & Token Bucket",
            "DNS, DHCP and ARP Protocol Flow",
        ],
        high: [
            "IPv4 vs IPv6 Header Comparison",
            "Subnetting & CIDR Notation",
            "TCP Three-Way Handshake",
        ],
        medium: [
            "Socket Programming Workflow",
            "CSMA/CD & CSMA/CA Protocol",
            "ICMP Error Reporting",
        ],
    },
    // Information Technology
    "operating systems": {
        veryHigh: [
            "CPU Scheduling Algorithms (Round Robin, SJF, Priority)",
            "Banker's Algorithm for Deadlock Avoidance",
            "Paging and Segmentation with TLB",
            "Critical Section Problem & Semaphores",
        ],
        high: [
            "Page Replacement Algorithms (FIFO, LRU, Optimal)",
            "Disk Scheduling (SSTF, SCAN, C-SCAN)",
            "Inter-Process Communication (IPC)",
        ],
        medium: [
            "Virtual Memory Thrashing",
            "File Allocation Methods (Contiguous, Linked, Indexed)",
        ],
    },
    "design and analysis of algorithms": {
        veryHigh: [
            "Divide and Conquer: Merge Sort & Master Theorem",
            "0/1 Knapsack Problem using Dynamic Programming",
            "Fractional Knapsack & Huffman Coding (Greedy)",
            "Bellman-Ford & Dijkstra Shortest Path",
        ],
        high: [
            "N-Queens Problem using Backtracking",
            "Prim's and Kruskal's Minimum Spanning Tree",
            "P, NP, NP-Complete & NP-Hard Classification",
        ],
        medium: [
            "Asymptotic Notations (Big-O, Omega, Theta)",
            "Travelling Salesperson Problem using Branch and Bound",
        ],
    },
    // Electronics & Telecommunication (E&TC)
    "digital communication": {
        veryHigh: [
            "Sampling Theorem & Nyquist Rate Proof",
            "Pulse Code Modulation (PCM) Transmitter & Receiver",
            "BPSK & QPSK Generation and Constellation Diagrams",
            "Matched Filter Receiver Peak SNR Derivation",
        ],
        high: [
            "Delta Modulation & Slope Overload Noise",
            "Intersymbol Interference (ISI) & Eye Diagram",
            "Shannon-Fano & Huffman Source Coding",
        ],
        medium: [
            "A-law and Mu-law Companding",
            "Cyclic Codes & Linear Block Code Syndromes",
        ],
    },
    "signals and systems": {
        veryHigh: [
            "LTI Systems Convolution Integral & Sum",
            "Continuous Time Fourier Transform Properties",
            "Laplace Transform & Region of Convergence (ROC)",
            "Z-Transform & Inverse Z-Transform for Discrete Systems",
        ],
        high: [
            "Signal Operations (Time Shifting, Scaling, Inversion)",
            "Trigonometric & Exponential Fourier Series",
            "System Stability & Causality in s-domain",
        ],
        medium: [
            "Even and Odd Signal Components",
            "Dirichlet Conditions for Fourier Series",
        ],
    },
    // Mechanical Engineering
    thermodynamics: {
        veryHigh: [
            "Derivation of Steady Flow Energy Equation (SFEE)",
            "Second Law of Thermodynamics (Kelvin-Planck vs Clausius)",
            "Rankine Cycle with Reheat & Regeneration on T-s Diagram",
            "Principle of Increase of Entropy & Clausius Inequality",
        ],
        high: [
            "Carnot Cycle Efficiency & Carnot Theorem",
            "Availability and Irreversibility Expressions",
            "Psychrometric Chart Processes & Air Conditioning",
        ],
        medium: [
            "Zeroth Law & Temperature Measurement Scales",
            "Steam Nozzle Critical Pressure Ratio",
        ],
    },
    "fluid mechanics": {
        veryHigh: [
            "Bernoulli's Equation Derivation & Assumptions",
            "Darcy-Weisbach Equation for Major Pipe Head Loss",
            "Venturimeter Discharge Formula",
            "Boundary Layer Thickness & Separation on Aerofoils",
        ],
        high: [
            "Continuity Equation in 3D Cartesian Coordinates",
            "Laminar Flow between Parallel Plates (Hagen-Poiseuille)",
            "Metacentric Height & Experimental Determination",
        ],
        medium: [
            "Stream Function & Velocity Potential Function",
            "Minor Losses in Pipes (Sudden Expansion, Contraction)",
        ],
    },
    "heat transfer": {
        veryHigh: [
            "Fourier's Law of 1D Steady State Conduction through Composite Wall",
            "Heat Transfer from Fins with Different Boundary Conditions",
            "Logarithmic Mean Temperature Difference (LMTD) for Heat Exchangers",
            "Stefan-Boltzmann Law & Radiation Shape Factor Properties",
        ],
        high: [
            "Transient Heat Conduction (Lumped System Analysis)",
            "Effectiveness-NTU Method for Counter-flow Heat Exchanger",
            "Critical Thickness of Insulation for Cylinders",
        ],
        medium: [
            "Free vs Forced Convection Dimensionless Numbers (Nusselt, Reynolds, Prandtl)",
            "Wien's Displacement Law & Planck's Radiation Law",
        ],
    },
    "strength of materials": {
        veryHigh: [
            "Shear Force (SFD) & Bending Moment Diagrams (BMD)",
            "Bending Stress Formula (M/I = sigma/y = E/R)",
            "Torsion Equation for Circular Shafts (T/J = tau/r = G*theta/L)",
            "Principal Stresses & Mohr's Circle Construction",
        ],
        high: [
            "Euler's Column Buckling Theory & Effective Lengths",
            "Hooke's Law & Relations between Elastic Constants",
            "Shear Stress Distribution across Beam Cross-sections",
        ],
        medium: [
            "Strain Energy & Resilience",
            "Rankine-Gordon Formula for Columns",
        ],
    },
    // Civil Engineering
    surveying: {
        veryHigh: [
            "Levelling Methods (Rise and Fall vs Height of Collimation)",
            "Vernier Theodolite Traversing & Gale's Traverse Table",
            "Contour Interval, Characteristics & Uses of Contours",
            "Two-Point and Three-Point Problems in Plane Table Surveying",
        ],
        high: [
            "Tacheometric Surveying Stadia Method",
            "Setting Out Simple Circular Curves by Rankine's Method",
            "Total Station Features & Electronic Distance Measurement",
        ],
        medium: [
            "Prismatic Compass Local Attraction & Correction",
            "Remote Sensing & GIS Fundamentals",
        ],
    },
    "structural analysis": {
        veryHigh: [
            "Moment Distribution Method (Hardy Cross) for Continuous Beams",
            "Slope Deflection Method Equations & Beam Analysis",
            "Castigliano's First and Second Energy Theorems",
            "Influence Line Diagrams (ILD) for Simply Supported Beams",
        ],
        high: [
            "Macaulay's Method for Beam Deflection",
            "Clapeyron's Three Moment Theorem for Fixed Beams",
            "Muller-Breslau Principle for Indeterminate Structures",
        ],
        medium: [
            "Strain Energy due to Axial Load, Bending and Shear",
            "Propped Cantilever Analysis",
        ],
    },
    "concrete technology": {
        veryHigh: [
            "Concrete Mix Design as per IS 10262:2019 Guidelines",
            "Workability Tests: Slump Cone Test & Compacting Factor Test",
            "Non-Destructive Testing (Rebound Hammer & Ultrasonic Pulse)",
            "Compressive Strength Test of Concrete Cubes",
        ],
        high: [
            "Hydration of Cement & Bogue's Compounds",
            "Water-Cement Ratio Law (Abrams' Law)",
            "Self-Compacting Concrete (SCC) & Ready Mix Concrete",
        ],
        medium: [
            "Bleeding, Segregation & Curing Methods",
            "Chemical Admixtures (Plasticizers, Retarders, Accelerators)",
        ],
    },
    // Electrical Engineering
    "power systems": {
        veryHigh: [
            "Sag and Tension Calculation in Overhead Transmission Lines",
            "Corona Phenomenon (Critical Disruptive Voltage & Power Loss)",
            "ABCD Parameters of Nominal-T and Nominal-Pi Transmission Lines",
            "Grading of Underground Cables (Capacitance & Intersheath)",
        ],
        high: [
            "Types of Insulators & String Efficiency Improvement",
            "Inductance and Capacitance of 3-Phase Symmetrical Line",
            "Economics of Power Generation & Tariff Types",
        ],
        medium: [
            "Substation Layout & Grounding Practices",
            "Skin Effect and Proximity Effect",
        ],
    },
    "electrical machines": {
        veryHigh: [
            "Open Circuit (OC) and Short Circuit (SC) Tests on Single Phase Transformer",
            "Three Phase Induction Motor Torque-Slip Characteristics & Equation",
            "DC Motor Back EMF, Torque Equation & Speed Control Methods",
            "Three Phase Transformer Star-Delta & Scott Connection",
        ],
        high: [
            "Equivalent Circuit of Single Phase Transformer",
            "Starters for 3-Phase Induction Motor (Star-Delta, Auto-transformer)",
            "Armature Reaction and Commutation in DC Machines",
        ],
        medium: [
            "Parallel Operation of Transformers & Load Sharing",
            "Circle Diagram of Induction Motor",
        ],
    },
    // First Year Engineering (FE Common)
    "engineering mathematics 1": {
        veryHigh: [
            "Euler's Theorem for Homogeneous Functions & Applications",
            "Jacobians and Functional Dependence J(u,v)/J(x,y)",
            "Rank of Matrix using Echelon Form & Normal Form",
            "Eigenvalues, Eigenvectors & Cayley-Hamilton Theorem",
        ],
        high: [
            "Maxima and Minima of Functions of Two Variables",
            "Fourier Series Expansion in Interval (-pi, pi) & (0, 2L)",
            "Consistency and Solution of Non-homogeneous Equations AX = B",
        ],
        medium: [
            "Taylor's and Maclaurin's Series Expansions",
            "Rolle's and Lagrange's Mean Value Theorems",
        ],
    },
    "engineering physics": {
        veryHigh: [
            "Interference in Wedge-shaped Thin Film & Newton's Rings Experiment",
            "Fraunhofer Diffraction at Single Slit & Diffraction Grating",
            "Schrodinger Time-Independent Wave Equation for Particle in 1D Box",
            "Lasers: Population Inversion, He-Ne Laser & Nd:YAG Laser",
        ],
        high: [
            "Hall Effect & Determination of Hall Coefficient",
            "Superconductivity: Meissner Effect, Type I and Type II Superconductors",
            "Fiber Optics: Numerical Aperture & Acceptance Angle",
        ],
        medium: [
            "de Broglie Hypothesis & Matter Waves",
            "Synthesis of Nanomaterials (Top-down & Bottom-up)",
        ],
    },
    "basic electrical engineering": {
        veryHigh: [
            "Star-Delta and Delta-Star Transformations with Circuit Problems",
            "Single Phase AC Series R-L-C Resonance & Power Triangle",
            "Measurement of Three Phase Power using Two-Wattmeter Method",
            "Single Phase Transformer EMF Equation & OC/SC Testing",
        ],
        high: [
            "DC Motor Working Principle, Back EMF & Torque Equation",
            "Faraday's Laws of Electromagnetic Induction & Self/Mutual Inductance",
            "Batteries (Lead-Acid) & Earthing Systems (Pipe/Plate Earthing)",
        ],
        medium: [
            "KCL, KVL and Mesh Analysis in DC Circuits",
            "Power Factor Improvement Techniques",
        ],
    },
    "programming and problem solving": {
        veryHigh: [
            "Python Functions, Parameter Passing, Default Arguments & Recursion",
            "List Comprehensions & Dictionary Operations in Python",
            "File Handling in Python (Reading, Writing Text & CSV Files)",
            "Object Oriented Programming in Python (Classes, Objects, Inheritance)",
        ],
        high: [
            "Decision Making (if-elif-else) & Loops (for, while, break, continue)",
            "String Slicing, Built-in String & Tuple Methods",
            "Algorithms and Flowcharts for Numerical Problem Solving",
        ],
        medium: [
            "Exception Handling (try-except-finally blocks)",
            "Set Operations (Union, Intersection, Difference)",
        ],
    },
};
// @desc Get topic predictions for a subject
// @route GET /api/predictions/:subject
// @access Public
const getPrediction = async (req, res) => {
    try {
        const subjectParam = req.params.subject;
        const subject = Array.isArray(subjectParam) ? subjectParam[0] : (subjectParam ?? "");
        const normalizedSubject = subject.toLowerCase().trim().replace(/-/g, " ");
        const dbStatus = (0, db_1.getDBStatus)();
        const cacheKey = (0, cacheService_1.buildCacheKey)("predictions", normalizedSubject);
        const result = await (0, cacheService_1.cacheGetOrSet)(cacheKey, async () => {
            let papers;
            if (!dbStatus.fallbackMode) {
                papers = await QuestionPaper_1.default.find({
                    subject: { $regex: new RegExp(`^${normalizedSubject}$`, "i") },
                }).lean();
                if (!papers.length) {
                    papers = await QuestionPaper_1.default.find().lean();
                }
            }
            else {
                papers = memoryStore_1.memoryStore.papers.filter((p) => p.subject.toLowerCase() === normalizedSubject);
                if (!papers.length)
                    papers = memoryStore_1.memoryStore.papers;
            }
            const topics = (0, paperController_1.calculateTopicFrequency)(papers, normalizedSubject);
            const veryHigh = [];
            const high = [];
            const medium = [];
            topics.forEach((t) => {
                if (t.count >= 15)
                    veryHigh.push(t.topic);
                else if (t.count >= 8)
                    high.push(t.topic);
                else if (t.count > 0)
                    medium.push(t.topic);
            });
            const baseline = DEFAULT_PREDICTIONS[normalizedSubject] ??
                DEFAULT_PREDICTIONS["web technology"];
            return {
                veryHigh: Array.from(new Set([...veryHigh, ...(veryHigh.length === 0 ? baseline.veryHigh : [])])),
                high: Array.from(new Set([...high, ...(high.length === 0 ? baseline.high : [])])),
                medium: Array.from(new Set([...medium, ...(medium.length === 0 ? baseline.medium : [])])),
            };
        }, { ttl: env_1.env.cache.ttlPredictions });
        res.json(result);
    }
    catch (error) {
        console.error("Prediction Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.getPrediction = getPrediction;

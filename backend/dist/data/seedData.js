"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mockTestsData = exports.notesData = exports.unitAnalysisData = exports.initialQuestionPapers = void 0;
// Pre-seeded SPPU Exam Papers, Unit Analysis & Notes
const fs = require("fs");
const path = require("path");
const initialQuestionPapers = [
    {
        id: "qp-wt-2025-end",
        subject: "web technology",
        examYear: "2025",
        examType: "End Sem",
        content: `SAVITRIBAI PHULE PUNE UNIVERSITY - B.E. (Computer Engineering)
Subject: Web Technology (WT) - 2019 Course
Q1. (a) What are the strengths of XML technology? Explain the need for XML and DTD. (8 Marks)
    (b) Compare doGet() and doPost() methods in Servlet with lifecycle diagram. (8 Marks)
Q2. (a) Explain Session Management using Cookies, URL Rewriting and HttpSession with examples. (8 Marks)
    (b) Write a note on AJAX. Explain how AJAX handles asynchronous requests. (8 Marks)
Q3. (a) Explain Struts Architecture with a neat diagram. List important interceptors. (8 Marks)
    (b) Draw and explain MVC architecture for developing web application using JSP and Servlets. (8 Marks)
Q4. (a) Explain WSDL and SOAP. Identify and justify the benefits of Web Services. (8 Marks)
    (b) Explain JSP Life Cycle in detail with implicit objects. (8 Marks)
Q5. (a) Explain different types of Arrays in PHP with code examples. (8 Marks)
    (b) Write PHP code to connect MySQL database and display records from a student table. (8 Marks)
Q6. (a) Explain Session Tracking techniques in PHP using cookies and session variables. (8 Marks)
    (b) What is NodeJS? Explain event-driven non-blocking I/O model of NodeJS. (8 Marks)
Q7. (a) Draw and explain .NET Framework Architecture. What is ASP.NET? (8 Marks)
    (b) Explain components of WAP and WML architecture in detail. (8 Marks)
Q8. (a) Explain Ruby programming language with its features and array operations. (8 Marks)
    (b) Explain Ruby on Rails framework. How is AJAX used in Rails? (8 Marks)
    (c) Explain EJB concept, architecture and role of EJB container. (8 Marks)`
    },
    {
        id: "qp-wt-2024-insem",
        subject: "web technology",
        examYear: "2024",
        examType: "In Sem",
        content: `SPPU B.E. Examination - Web Technology In-Sem Exam
Q1. (a) Distinguish between Internal DTD and External DTD with syntax. (5 Marks)
    (b) Explain Servlet Life cycle methods init, service and destroy. (5 Marks)
Q2. (a) Explain doGet and doPost in Servlet. How are Cookies used to track a Session? (5 Marks)
    (b) What do you understand by AJAX? Explain XMLHttpRequest object. (5 Marks)
Q3. (a) Explain JSP support for MVC paradigm. (5 Marks)
    (b) Differentiate between JavaBeans and EJB. (5 Marks)`
    },
    {
        id: "qp-dbms-2025-end",
        subject: "dbms",
        examYear: "2025",
        examType: "End Sem",
        content: `SAVITRIBAI PHULE PUNE UNIVERSITY - B.E. (Computer Engineering)
Subject: Database Management Systems (DBMS)
Q1. (a) Explain ER Diagram with entity sets, attributes, keys and mapping constraints. (8 Marks)
    (b) Explain Normalization. Differentiate 1NF, 2NF, 3NF and BCNF with examples. (8 Marks)
Q2. (a) Explain ACID properties of Transaction Management. (8 Marks)
    (b) Explain Deadlock Handling and prevention in DBMS. (8 Marks)
Q3. (a) Explain Relational Algebra operations: Selection, Projection, Cartesian Product and Joins. (8 Marks)
    (b) Explain Concurrency Control protocols: 2-Phase Locking and Timestamp ordering. (8 Marks)`
    },
    {
        id: "qp-ai-2025-end",
        subject: "artificial intelligence",
        examYear: "2025",
        examType: "End Sem",
        content: `SAVITRIBAI PHULE PUNE UNIVERSITY - Artificial Intelligence
Q1. (a) Explain A* Algorithm with heuristic evaluation function f(n) = g(n) + h(n). (8 Marks)
    (b) Explain Minimax search algorithm with Alpha-Beta pruning diagram. (8 Marks)
Q2. (a) Explain Knowledge Representation using First Order Predicate Logic and Semantic Networks. (8 Marks)
    (b) Explain Wumpus World environment PEAS description and properties. (8 Marks)`
    },
    {
        id: "qp-dsbda-2025-end",
        subject: "dsbda",
        examYear: "2025",
        examType: "End Sem",
        content: `SAVITRIBAI PHULE PUNE UNIVERSITY - DSBDA
Q1. (a) Explain Data Preprocessing steps: Data Cleaning, Integration, Transformation and Reduction. (8 Marks)
    (b) Explain Big Data characteristics 5 V's: Volume, Velocity, Variety, Veracity, Value. (8 Marks)
Q2. (a) Explain Hadoop Architecture and MapReduce programming model. (8 Marks)
    (b) Explain Data Visualization using Python Pandas, NumPy and Matplotlib. (8 Marks)`
    },
    {
        id: "qp-cn-2025-end",
        subject: "computer networks",
        examYear: "2025",
        examType: "End Sem",
        content: `SAVITRIBAI PHULE PUNE UNIVERSITY - Computer Networks
Q1. (a) Compare OSI Model and TCP/IP Reference Model with layer-by-layer functions. (8 Marks)
    (b) Explain Distance Vector Routing vs Link State Routing algorithm. (8 Marks)
Q2. (a) Explain Congestion Control algorithms: Leaky Bucket and Token Bucket. (8 Marks)
    (b) Explain DNS, DHCP and ARP protocols in networking. (8 Marks)`
    }
];
exports.initialQuestionPapers = initialQuestionPapers;
const unitAnalysisData = {
    "web-technology": [
        {
            unitName: "Unit 1 - XML, DTD, Servlet, AJAX",
            veryHighChance: [
                "Servlet Life Cycle",
                "doGet vs doPost",
                "Session Tracking (Cookies & URL Rewriting)",
                "AJAX Fundamentals"
            ],
            highChance: [
                "XML Basics",
                "DTD (Internal vs External)",
                "XMLHttpRequest Object"
            ],
            rareQuestions: [
                "URL Rewriting Example Code",
                "XML Schema validation"
            ]
        },
        {
            unitName: "Unit 2 - JSP, MVC, Struts, Web Services",
            veryHighChance: [
                "JSP Life Cycle & Implicit Objects",
                "MVC Architecture in Web Apps",
                "Struts Architecture & Interceptors",
                "SOAP vs REST & WSDL"
            ],
            highChance: [
                "Web Services Benefits",
                "JSP Directives vs Scriptlets",
                "Action Mapping in Struts"
            ],
            rareQuestions: [
                "Custom JSP Tag Libraries",
                "Interceptors custom creation"
            ]
        },
        {
            unitName: "Unit 3 - PHP",
            veryHighChance: [
                "PHP Arrays (Indexed, Associative, Multidimensional)",
                "Session Tracking in PHP (session_start)",
                "PHP with MySQL Database Connectivity"
            ],
            highChance: [
                "PHP Functions and Scope",
                "Form Handling GET vs POST in PHP"
            ],
            rareQuestions: [
                "Multidimensional Array Sorting",
                "PHP File Upload Handling"
            ]
        },
        {
            unitName: "Unit 4 - ASP.NET, WAP, WML, NodeJS",
            veryHighChance: [
                "NodeJS Non-blocking Event Loop",
                "ASP.NET Architecture & Controls",
                "WAP Architecture & WML Components"
            ],
            highChance: [
                "C# vs Java Features",
                "WML Elements and Decks"
            ],
            rareQuestions: [
                "ASP.NET State Management",
                "Node.js Stream API"
            ]
        },
        {
            unitName: "Unit 5 - Ruby, Rails, EJB",
            veryHighChance: [
                "Ruby Language Features & Arrays",
                "Ruby on Rails (RoR) Framework & AJAX",
                "EJB Architecture & Container Services"
            ],
            highChance: [
                "Modules and Mixins in Ruby",
                "Session Beans vs Entity Beans in EJB"
            ],
            rareQuestions: [
                "Document Request in Rails",
                "Message-Driven Beans"
            ]
        }
    ],
    "dbms": [
        {
            unitName: "Unit 1 - ER Model & Database Design",
            veryHighChance: ["ER Diagram & Notation", "Mapping Cardinalities & Constraints"],
            highChance: ["Keys (Candidate, Primary, Foreign)", "Attributes & Specialization"],
            rareQuestions: ["Weak Entity Set Reduction", "Aggregation in ER"]
        },
        {
            unitName: "Unit 2 - Relational Model & Normalization",
            veryHighChance: ["Normalization (1NF, 2NF, 3NF, BCNF)", "Functional Dependency & Lossless Decomposition"],
            highChance: ["Relational Algebra Operations", "SQL Joins & Nested Queries"],
            rareQuestions: ["Tuple Relational Calculus", "Domain Relational Calculus"]
        },
        {
            unitName: "Unit 3 - Transaction & Concurrency Control",
            veryHighChance: ["ACID Properties", "Deadlock Prevention & Detection", "Two-Phase Locking (2PL)"],
            highChance: ["Timestamp Ordering Protocol", "Serializability & Conflict Equivalence"],
            rareQuestions: ["Multiple Granularity Locking", "ARIES Recovery Algorithm"]
        }
    ],
    "dsbda": [
        {
            unitName: "Unit 1 - Data Analytics & Preprocessing",
            veryHighChance: ["Data Preprocessing (Cleaning, Transformation)", "Data Visualization with Matplotlib & Seaborn"],
            highChance: ["NumPy Array Computations", "Pandas DataFrame Manipulation"],
            rareQuestions: ["Outlier Detection Techniques", "Z-score normalization"]
        },
        {
            unitName: "Unit 2 - Big Data Technologies & Hadoop",
            veryHighChance: ["Hadoop Architecture (HDFS & YARN)", "MapReduce Programming Paradigm"],
            highChance: ["5 V's of Big Data", "Pig and Hive Overview"],
            rareQuestions: ["HDFS Block Replication Strategy", "Hadoop Ecosystem Tools"]
        }
    ],
    "artificial-intelligence": [
        {
            unitName: "Unit 1 - AI Fundamentals & Search",
            veryHighChance: ["A* Search Algorithm", "Minimax Algorithm with Alpha-Beta Pruning"],
            highChance: ["Knowledge Representation (First Order Logic)", "Wumpus World Simulation"],
            rareQuestions: ["Hill Climbing Local Maxima", "Constraint Satisfaction Problems"]
        }
    ],
    "computer-networks": [
        {
            unitName: "Unit 1 - Networking Basics & Reference Models",
            veryHighChance: ["OSI 7 Layer Model vs TCP/IP", "Distance Vector vs Link State Routing"],
            highChance: ["Congestion Control (Leaky Bucket, Token Bucket)", "DNS, DHCP and ARP Protocols"],
            rareQuestions: ["IPv4 vs IPv6 Header Comparison", "Socket Programming Workflow"]
        }
    ]
};
exports.unitAnalysisData = unitAnalysisData;
const notesData = {
    "web-technology": [
        {
            unit: "Unit 1 - XML, DTD, Servlet, AJAX",
            topics: [
                "XML Basics & Tree Structure",
                "Internal and External DTD Structure",
                "Servlet Life Cycle (init, service, destroy)",
                "doGet() vs doPost() In-depth Comparison",
                "Session Tracking via Cookies, URL Rewriting, HttpSession",
                "AJAX Fundamentals and XMLHttpRequest State Changes"
            ]
        },
        {
            unit: "Unit 2 - JSP, MVC, Struts, Web Services",
            topics: [
                "JSP Life Cycle & Implicit Objects (request, response, session, out)",
                "MVC Architecture Implementation Pattern",
                "Struts Framework (ActionServlet, ActionForm, ActionMapping)",
                "SOAP vs REST Architecture Comparison",
                "WSDL Elements (types, message, portType, binding, service)"
            ]
        },
        {
            unit: "Unit 3 - PHP",
            topics: [
                "PHP Arrays (Indexed, Associative, Multidimensional)",
                "PHP Session Management (session_start, $_SESSION)",
                "PHP MySQL Database Connection & CRUD Operations",
                "Superglobals ($_GET, $_POST, $_COOKIE, $_SERVER)"
            ]
        },
        {
            unit: "Unit 4 - ASP.NET, WAP, WML, NodeJS",
            topics: [
                "NodeJS Architecture: Event Loop & Single-Threaded Non-blocking I/O",
                "ASP.NET Page Life Cycle & Web Forms",
                "WAP Gateway and Protocol Stack",
                "WML Decks, Cards, and Navigation Elements"
            ]
        },
        {
            unit: "Unit 5 - Ruby, Rails, EJB",
            topics: [
                "Ruby Syntax, OOP Concepts, Mixins, and Arrays",
                "Ruby on Rails MVC Architecture, Active Record & Scaffolding",
                "EJB Architecture: Session Beans (Stateless, Stateful) & Message-Driven Beans",
                "EJB Container Life Cycle Management"
            ]
        }
    ],
    "dbms": [
        {
            unit: "Unit 1 - ER Model",
            topics: [
                "Entity Sets, Strong vs Weak Entities",
                "Attributes, Keys, and Cardinality Constraints",
                "Reduction of ER Schema to Relational Tables"
            ]
        },
        {
            unit: "Unit 2 - Relational Model & Normalization",
            topics: [
                "Functional Dependency & Inference Rules (Armstrong's Axioms)",
                "1NF, 2NF, 3NF, and Boyce-Codd Normal Form (BCNF)",
                "Relational Algebra Operators: Select, Project, Join, Union, Difference"
            ]
        },
        {
            unit: "Unit 3 - Transaction & Concurrency",
            topics: [
                "ACID Properties (Atomicity, Consistency, Isolation, Durability)",
                "Concurrency Control: Strict Two-Phase Locking (2PL)",
                "Deadlock Detection, Prevention & Wait-Die / Wound-Wait Schemes"
            ]
        }
    ]
};
exports.notesData = notesData;
const mockTestsData = [
    {
        id: "mt-wt-01",
        subject: "web technology",
        title: "Web Technology Unit 1 & 2 SPPU Mock Exam",
        durationMinutes: 20,
        questions: [
            {
                question: "Which HTTP method is considered idempotent and safe according to HTTP specifications?",
                options: ["POST", "GET", "PUT", "DELETE"],
                correctAnswer: 1,
                explanation: "GET requests are idempotent and should only retrieve data without causing server-side modifications."
            },
            {
                question: "In the Servlet lifecycle, which method is executed only once when the servlet is first instantiated?",
                options: ["service()", "doGet()", "init()", "destroy()"],
                correctAnswer: 2,
                explanation: "init() is called by the servlet container once to initialize servlet resources."
            },
            {
                question: "Which implicit object in JSP corresponds to the ServletContext interface?",
                options: ["application", "session", "pageContext", "config"],
                correctAnswer: 0,
                explanation: "The 'application' implicit object represents the global ServletContext shared by all web application servlets/JSPs."
            },
            {
                question: "Which component in the Apache Struts architecture acts as the Front Controller?",
                options: ["ActionForm", "ActionServlet", "ActionMapping", "Tiles"],
                correctAnswer: 1,
                explanation: "ActionServlet intercepts incoming client requests and delegates them to specific Action classes."
            },
            {
                question: "What state value represents 'DONE' in the XMLHttpRequest readyState property?",
                options: ["1", "2", "3", "4"],
                correctAnswer: 3,
                explanation: "readyState 4 indicates the operation is complete and the entire response has been received."
            }
        ]
    },
    {
        id: "mt-dbms-01",
        subject: "dbms",
        title: "DBMS Relational Model & Normalization Mock Exam",
        durationMinutes: 20,
        questions: [
            {
                question: "A relation is in 3NF if and only if for every functional dependency X -> Y, which condition holds?",
                options: [
                    "X is a super key or Y is a prime attribute",
                    "X is a candidate key and Y is non-prime",
                    "All attributes must be atomic",
                    "There are no multi-valued dependencies"
                ],
                correctAnswer: 0,
                explanation: "In 3NF, either X is a super key or Y is part of a candidate key (prime attribute)."
            },
            {
                question: "Which ACID property guarantees that all transactions are executed as a single indivisible unit of work?",
                options: ["Consistency", "Atomicity", "Isolation", "Durability"],
                correctAnswer: 1,
                explanation: "Atomicity ensures 'all or nothing' transaction execution."
            }
        ]
    }
];
exports.mockTestsData = mockTestsData;

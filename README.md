# Tachyon is perplexity but for NASA space biology papers (and faster)

An intelligent system that answers questions about NASA's space biology research by searching through a database of scientific papers and using AI agents to analyze the findings.

## What This System Does

Instead of manually reading through hundreds of research papers, you can ask questions in plain English like "What genes are affected by microgravity?" and get comprehensive answers backed by actual research data. The system finds relevant information, analyzes it from multiple perspectives, and explains its reasoning.

## How It Works

### Step 1: Understanding Your Question

When you ask a question, the system:
- Converts your question into a database search
- Finds papers, experiments, genes, and other relevant information
- Ranks results by how relevant they are to your question

### Step 2: Analyzing the Data

Six specialized AI agents examine the data, each focusing on different aspects:

- **Risk Analysis Agent**: Looks at health dangers and safety concerns for astronauts
- **Molecular Mechanism Expert**: Examines how genes and proteins respond to space conditions
- **Statistical Evidence Evaluator**: Checks which findings have strong scientific proof
- **Cross-Study Consensus Builder**: Finds where multiple studies agree or disagree
- **Research Gap Identifier**: Spots areas that haven't been studied yet
- **Visual Data Specialist**: Finds relevant charts, graphs, and tables

### Step 3: Putting It All Together

The system combines what all agents found into a complete answer that includes:
- A clear response to your question
- The reasoning process used to reach that answer
- Key scientific findings with supporting evidence
- Areas where more research is needed
- Relevant charts and figures
- References to the original research papers

## What's in the Database

The database contains information about:
- Scientific papers and experiments
- Genes, proteins, and biological pathways
- Organisms studied (mice, rats, humans, cells, etc.)
- Space conditions (microgravity, radiation, isolation)
- Health risks and potential solutions
- Experimental measurements and results

All this information is connected, so the system can trace relationships like "which genes are affected by radiation in mouse experiments."

## Key Features

### Evidence-Based Answers

Every claim in the answer comes from actual research papers. You can trace each statement back to its source.

### Transparent Reasoning

The system shows you its thought process, so you understand how it arrived at its conclusions rather than just seeing a final answer.

### Quality Scoring

Each piece of evidence gets a confidence score based on:
- Statistical significance (p-values, sample sizes)
- How many studies found similar results
- The quality of the experimental methods

### Conversation Memory

The system remembers your previous questions in the conversation, so you can ask follow-up questions naturally.

### Gap Identification

Beyond answering your question, the system tells you what hasn't been studied yet, helping identify opportunities for future research.

### Visual Results

When relevant, the system retrieves charts, graphs, and data tables from the research papers to supplement text answers.

## Example Questions You Can Ask

- "What are the health risks of long-term space travel?"
- "How does microgravity affect bone density?"
- "Which genes show altered expression in space?"
- "What countermeasures exist for muscle atrophy in astronauts?"
- "Are there contradictions in radiation research findings?"
- "What organisms have been studied in microgravity conditions?"

## What You Get in a Response

**The Answer**: A clear, comprehensive response to your question

**The Reasoning**: Step-by-step explanation of how the answer was reached

**Key Findings**: The most important discoveries from the research

**Supporting Evidence**: Statistics, measurements, and data that back up the findings

**Knowledge Gaps**: What we don't know yet and what needs more research

**Visual Data**: Relevant charts and graphs from the papers

**Sources**: Complete references to all research papers cited

**Confidence Score**: How reliable the answer is based on the available evidence

## Why This System Is Useful

### For Researchers
- Quickly review literature across hundreds of papers
- Find contradictions or gaps in the research
- Identify areas needing more study
- Track how findings connect across different experiments

### For Mission Planners
- Assess health risks for space missions
- Evaluate proposed countermeasures
- Understand consensus across studies
- Make evidence-based decisions

### For Scientists
- Explore molecular mechanisms in space conditions
- Find relevant statistical evidence quickly
- Discover connections between different areas of research
- Generate hypotheses for future experiments

## Technical Components

**Database**: Neo4j (stores connected research data) and MongoDB (stores images and tables)

**AI Agents**: Multiple specialized programs that analyze data independently

**Query System**: Converts plain English questions into database searches

**Synthesis Engine**: Combines findings from all agents into coherent answers

## Getting Started

1. Ask your question in plain English
2. The system searches the database and analyzes findings
3. Review the comprehensive answer with supporting evidence
4. Ask follow-up questions to dig deeper
5. Explore suggested research gaps and future directions

---

*This system makes decades of space biology research instantly searchable and understandable, accelerating scientific discovery and evidence-based decision making.*
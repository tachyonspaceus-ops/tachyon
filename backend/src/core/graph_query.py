# -*- coding: utf-8 -*-
"""
Natural Language to Knowledge Graph Query System v4
HIGH-IMPACT FEATURES: Validation, Query Templates, Result Ranking, Performance Monitoring
"""

import json
import re
import time
#import networkx as nx
from typing import Dict, List, Any, Tuple, Optional
import matplotlib.pyplot as plt
from matplotlib.patches import Patch
import logging
from dotenv import load_dotenv

import os
import json
import time
import re
import heapq

# from PIL import Image
# import matplotlib.pyplot as plt
# import pandas as pd
# import numpy as np
# from sklearn.feature_extraction.text import TfidfVectorizer
# from sklearn.metrics.pairwise import cosine_similarity
# from sklearn.cluster import DBSCAN
# from sentence_transformers import SentenceTransformer
# import seaborn as sns

from groq import Groq
from neo4j import GraphDatabase


logger = logging.getLogger(__name__)

load_dotenv()

NEO4J_URI = os.getenv("NEO4J_URI")
NEO4J_USER = os.getenv("NEO4J_USER")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD")

try:
    GROQ_API_KEY = os.getenv("GROQ_API_KEY")
    groq_client = Groq(api_key=GROQ_API_KEY)
except Exception as e:
    logger.error(f"Failed to initialize Groq: {e}")
    raise

try:
    neo4j_driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))
    neo4j_driver.verify_connectivity()
    logger.info("Neo4j connection established")
except Exception as e:
    logger.error(f"Failed to connect to Neo4j: {e}")
    raise

class NaturalLanguageGraphQuery:
    """
    Production-ready natural language to Neo4j converter
    with validation, templates, and intelligent ranking
    """

    def __init__(self, groq_client, neo4j_driver):
        self.groq_client = groq_client
        self.neo4j_driver = neo4j_driver
        self.query_history = []  # Track successful queries

        # Your actual schema
        self.schema = {
            "nodes": {
                "Biomarker": ["name", "description"],
                "Condition": ["type", "description"],
                "Countermeasure": ["name", "description"],
                "Experiment": ["description", "sample_size", "duration"],
                "Figure": ["id", "caption", "filename"],
                "Finding": ["description", "direction", "magnitude", "p_value"],
                "Gene": ["symbol", "name", "context"],
                "HealthRisk": ["description", "mission_relevance", "severity"],
                "Measurement": ["type", "value", "unit"],
                "Method": ["name", "description"],
                "Organism": ["species", "common_name"],
                "Paper": ["pmc_id", "title", "abstract"],
                "Pathway": ["name", "description"],
                "Protein": ["name", "symbol"],
                "Table": ["id", "filename", "key_findings"]
            },
            "relationships": [
                "AFFECTS", "AFFECTS_PATHWAY", "CONTAINS_FIGURE", "CONTAINS_MEASUREMENT",
                "CONTAINS_TABLE", "DECREASES", "DEMONSTRATES_METHOD", "DESCRIBES_EXPERIMENT",
                "EXPOSED_TO", "IDENTIFIED_GENE", "IDENTIFIES_RISK", "INCREASES",
                "MEASURES", "PRODUCED_FINDING", "PROPOSES_COUNTERMEASURE",
                "STUDIED_ORGANISM", "USED_METHOD"
            ]
        }

        # Query templates for common tasks
        self.templates = {
            "papers_by_organism": {
                "cypher": """
                    MATCH (p:Paper)-[r1:DESCRIBES_EXPERIMENT]->(e:Experiment)
                          -[r2:STUDIED_ORGANISM]->(o:Organism)
                    WHERE toLower(o.species) CONTAINS toLower($organism)
                    RETURN p, r1, e, r2, o LIMIT 40
                """,
                "description": "Papers studying specific organism"
            },
            "genes_by_condition": {
                "cypher": """
                    MATCH (e:Experiment)-[r1:EXPOSED_TO]->(c:Condition),
                          (e)-[r2:IDENTIFIED_GENE]->(g:Gene)
                    WHERE toLower(c.type) CONTAINS toLower($condition)
                    RETURN e, r1, c, r2, g LIMIT 40
                """,
                "description": "Genes identified under specific condition"
            },
            "health_risks": {
                "cypher": """
                    MATCH (p:Paper)-[r:IDENTIFIES_RISK]->(hr:HealthRisk)
                    RETURN p, r, hr LIMIT 40
                """,
                "description": "Health risks identified in research"
            },
            "countermeasures": {
                "cypher": """
                    MATCH (p:Paper)-[r:PROPOSES_COUNTERMEASURE]->(cm:Countermeasure)
                    RETURN p, r, cm LIMIT 40
                """,
                "description": "Proposed countermeasures"
            },
            "gene_pathways": {
                "cypher": """
                    MATCH (g:Gene)-[r:AFFECTS_PATHWAY]->(pw:Pathway)
                    RETURN g, r, pw LIMIT 40
                """,
                "description": "Gene-pathway relationships"
            }
        }

        self._cache_sample_values()

    def _cache_sample_values(self):
        """Cache sample values for intelligent query suggestions"""
        try:
            with self.neo4j_driver.session() as session:
                # Sample conditions
                cond = session.run("MATCH (c:Condition) RETURN DISTINCT c.type as type LIMIT 10").data()
                self.sample_conditions = [c['type'] for c in cond if c.get('type')]

                # Sample organisms
                org = session.run("MATCH (o:Organism) RETURN DISTINCT o.species as species LIMIT 10").data()
                self.sample_organisms = [o['species'] for o in org if o.get('species')]

                # Sample genes
                genes = session.run("MATCH (g:Gene) RETURN DISTINCT g.symbol as symbol LIMIT 10").data()
                self.sample_genes = [g['symbol'] for g in genes if g.get('symbol')]

        except Exception as e:
            logger.warning(f"Could not cache samples: {e}")
            self.sample_conditions = []
            self.sample_organisms = []
            self.sample_genes = []

    def _detect_template_query(self, natural_query: str) -> Optional[Tuple[str, Dict]]:
        """Detect if query matches a template pattern"""
        query_lower = natural_query.lower()

        # Pattern matching for templates
        if any(term in query_lower for term in ['organism', 'species', 'studied']):
            for org in self.sample_organisms:
                if org.lower() in query_lower:
                    return "papers_by_organism", {"organism": org}

        if any(term in query_lower for term in ['gene', 'genetic']) and \
           any(term in query_lower for term in ['condition', 'exposed', 'microgravity', 'radiation']):
            for cond in self.sample_conditions:
                if cond.lower() in query_lower:
                    return "genes_by_condition", {"condition": cond}

        if 'health risk' in query_lower or 'risk' in query_lower:
            return "health_risks", {}

        if 'countermeasure' in query_lower:
            return "countermeasures", {}

        if 'pathway' in query_lower and 'gene' in query_lower:
            return "gene_pathways", {}

        return None

    def _validate_cypher(self, cypher: str) -> Tuple[bool, List[str]]:
        """Validate Cypher query for common issues"""
        issues = []

        # Check basic structure
        if not any(kw in cypher.upper() for kw in ['MATCH', 'RETURN']):
            issues.append("Missing MATCH or RETURN clause")

        # Check for relationship variables in RETURN
        rel_vars = re.findall(r'-\[(\w+):', cypher)
        if rel_vars:
            return_clause = cypher.split('RETURN')[-1] if 'RETURN' in cypher else ''
            missing_vars = [var for var in rel_vars if var not in return_clause]
            if missing_vars:
                issues.append(f"Relationship variables not in RETURN: {missing_vars}")

        # Check for LIMIT clause
        if 'LIMIT' not in cypher.upper():
            issues.append("Missing LIMIT clause (recommended for performance)")

        # Check for invalid node types
        node_types = re.findall(r'\(:\s*(\w+)\)', cypher)
        invalid_nodes = [n for n in node_types if n not in self.schema['nodes']]
        if invalid_nodes:
            issues.append(f"Invalid node types: {invalid_nodes}")

        # Check for invalid relationships
        rel_types = re.findall(r'\[:\s*(\w+)\]', cypher)
        invalid_rels = [r for r in rel_types if r not in self.schema['relationships']]
        if invalid_rels:
            issues.append(f"Invalid relationships: {invalid_rels}")

        return len(issues) == 0, issues

    def _auto_fix_query(self, cypher: str, issues: List[str]) -> str:
        """Attempt to auto-fix common query issues"""
        fixed = cypher

        # Add LIMIT if missing
        if "Missing LIMIT" in str(issues):
            if 'LIMIT' not in fixed.upper():
                fixed = fixed.strip()
                if not fixed.endswith(';'):
                    fixed += '\nLIMIT 40'

        # Add missing relationship variables to RETURN
        for issue in issues:
            if "Relationship variables not in RETURN" in issue:
                rel_vars = re.findall(r'-\[(\w+):', fixed)
                return_clause = fixed.split('RETURN')[-1]

                for var in rel_vars:
                    if var not in return_clause and 'RETURN' in fixed:
                        # Insert variable after RETURN
                        fixed = fixed.replace('RETURN ', f'RETURN {var}, ', 1)

        return fixed

    def _get_schema_prompt(self) -> str:
        """Generate schema context for LLM"""

        schema_text = """# ACTUAL NEO4J DATABASE SCHEMA

## Node Types (with key properties):
- Biomarker, Condition, Countermeasure, Experiment, Figure, Finding, Gene,
  HealthRisk, Measurement, Method, Organism, Paper, Pathway, Protein, Table

## Relationship Types:
AFFECTS, AFFECTS_PATHWAY, CONTAINS_FIGURE, CONTAINS_MEASUREMENT, CONTAINS_TABLE,
DECREASES, DEMONSTRATES_METHOD, DESCRIBES_EXPERIMENT, EXPOSED_TO, IDENTIFIED_GENE,
IDENTIFIES_RISK, INCREASES, MEASURES, PRODUCED_FINDING, PROPOSES_COUNTERMEASURE,
STUDIED_ORGANISM, USED_METHOD

## CRITICAL RULES:
1. ALWAYS include relationship variables in RETURN: RETURN p, r, e (not just p, e)
2. Use WHERE with CONTAINS or toLower() for flexible text matching
3. Always include LIMIT clause (5-10 strict, not more than that please) (This is really important)
4. Return actual node/relationship objects, not just properties

## Query Pattern Examples:

```cypher
# CORRECT - includes relationship variable 'r'
MATCH (p:Paper)-[r:DESCRIBES_EXPERIMENT]->(e:Experiment)
RETURN p, r, e LIMIT 10

# CORRECT - multiple relationships
MATCH (p:Paper)-[r1:DESCRIBES_EXPERIMENT]->(e:Experiment)-[r2:STUDIED_ORGANISM]->(o:Organism)
WHERE toLower(o.species) CONTAINS 'musculus'
RETURN p, r1, e, r2, o LIMIT 10

# CORRECT - flexible condition matching
MATCH (e:Experiment)-[r1:EXPOSED_TO]->(c:Condition),
      (e)-[r2:IDENTIFIED_GENE]->(g:Gene)
WHERE toLower(c.type) CONTAINS 'gravity'
RETURN e, r1, c, r2, g LIMIT 10
```
"""
        if self.sample_conditions:
            schema_text += f"\nSample Conditions: {', '.join(self.sample_conditions[:5])}"
        if self.sample_organisms:
            schema_text += f"\nSample Organisms: {', '.join(self.sample_organisms[:5])}"

        return schema_text

    def _generate_cypher(self, natural_query: str) -> Tuple[str, str]:
        """Generate Cypher query using LLM, with structured context and validation."""

        system_prompt = (
            "You are a Cypher generation expert that converts natural language questions "
            "into executable Neo4j Cypher queries.\n"
            "Your goal: produce correct, safe, and minimal queries using the given schema.\n"
            "CRITICAL RULES:\n"
            "1. Always use existing node labels and relationship types ONLY from schema.\n"
            "2. Every MATCH clause must include at least one relationship variable (e.g. [r:TYPE]).\n"
            "3. Always include those relationship variables in RETURN.\n"
            "4. Use toLower() + CONTAINS for flexible text filters.\n"
            "5. ALWAYS end with LIMIT 10.\n"
            "6. Return full nodes and relationships (not properties only).\n"
            "7. Respond strictly as JSON — no extra text."
        )

        schema_context = self._get_schema_prompt()

        user_prompt = f"""
    SCHEMA CONTEXT:
    {schema_context}

    USER QUESTION:
    {natural_query}

    TASK:
    Write a single valid Neo4j Cypher query that best answers the question.
    Include a short description of what it does.

    RESPONSE FORMAT:
    {{
    "cypher": "<cypher_query_here>",
    "description": "<short_explanation_here>"
    }}
    """

        try:
            response = self.groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.3,
                response_format={"type": "json_object"}
            )

            result = json.loads(response.choices[0].message.content)
            cypher = result.get("cypher", "")
            description = result.get("description", "")

            # Validation
            valid, issues = self._validate_cypher(cypher)
            if not valid:
                logger.warning(f"Query validation issues: {issues}")
                cypher = self._auto_fix_query(cypher, issues)

            return cypher, description

        except Exception as e:
            logger.error(f"Query generation failed: {e}")
            return (
                "MATCH (p:Paper)-[r:DESCRIBES_EXPERIMENT]->(e:Experiment) RETURN p, r, e LIMIT 10",
                "Fallback query: Papers and experiments"
            )


    def _serialize_value(self, value):
        """Convert Neo4j types to JSON-serializable values"""
        from neo4j.time import DateTime, Date, Time, Duration

        if isinstance(value, (DateTime, Date, Time)):
            return str(value)
        elif isinstance(value, Duration):
            return str(value)
        elif isinstance(value, dict):
            return {k: self._serialize_value(v) for k, v in value.items()}
        elif isinstance(value, (list, tuple)):
            return [self._serialize_value(item) for item in value]
        else:
            return value

    def _suggest_more_questions(self, query: str, nodes: Dict) -> list:
        
        # Step 1: Build the message with context
        message = f"This is the question user asked: {query}\n"
        message += "These are the titles of papers retrieved as context:\n"

        for node in nodes:
            try:
                title = node['properties']['title']
                message += f"- {title}\n"
            except Exception as e:
                print("Exception occured:", e)
                pass

        message += "\nPlease provide exactly 5 more queries the user can ask, only return them as a JSON list of strings."

        # Step 2: Send to Groq API
        response = self.groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": message}],
            temperature=0.7,
            max_tokens=300,
        )

        # Step 3: Parse response
        raw_text = response.choices[0].message.content.strip()
        print("Raw txt", raw_text)
        try:
            questions = json.loads(raw_text)   # Expect JSON list
        except json.JSONDecodeError:
            # Fallback: split by newlines or bullets
            questions = [q.strip("-• ").strip() for q in raw_text.split("\n") if q.strip()]

        return questions

    def _execute_cypher(self, query: str, params: dict = None) -> Dict[str, Any]:
        """Execute Cypher and extract graph data"""

        try:
            with self.neo4j_driver.session() as session:
                result = session.run(query, parameters=params or {})

                nodes_dict = {}
                relationships = []

                for record in result:
                    for value in record.values():
                        # Handle nodes
                        if hasattr(value, 'labels'):
                            node_id = value.element_id
                            if node_id not in nodes_dict:
                                props = {k: self._serialize_value(v)
                                        for k, v in dict(value).items()
                                        if v is not None}

                                nodes_dict[node_id] = {
                                    "id": node_id,
                                    "labels": list(value.labels),
                                    "properties": props
                                }

                        # Handle relationships
                        elif hasattr(value, 'type'):
                            rel_props = {k: self._serialize_value(v)
                                        for k, v in dict(value).items()}

                            relationships.append({
                                "id": value.element_id,
                                "type": value.type,
                                "startNode": value.start_node.element_id,
                                "endNode": value.end_node.element_id,
                                "properties": rel_props
                            })

                            # Ensure nodes are captured
                            for node in [value.start_node, value.end_node]:
                                nid = node.element_id
                                if nid not in nodes_dict:
                                    props = {k: self._serialize_value(v)
                                            for k, v in dict(node).items()
                                            if v is not None}

                                    nodes_dict[nid] = {
                                        "id": nid,
                                        "labels": list(node.labels),
                                        "properties": props
                                    }

                nodes = list(nodes_dict.values())
                node_types = list(set(label for node in nodes for label in node["labels"]))

                return {
                    "nodes": nodes,
                    "relationships": relationships,
                    "summary": {
                        "node_count": len(nodes),
                        "relationship_count": len(relationships),
                        "node_types": node_types
                    }
                }

        except Exception as e:
            logger.error(f"Query execution failed: {e}")
            return {"error": str(e), "nodes": [], "relationships": [], "summary": {}}

    def _rank_results(self, graph_data: Dict, natural_query: str) -> Dict:
        """Rank nodes by relevance to query"""
        query_terms = set(natural_query.lower().split())

        for node in graph_data['nodes']:
            score = 0
            props = node['properties']

            # Score based on property matches
            for key, value in props.items():
                if isinstance(value, str):
                    value_lower = value.lower()
                    # Exact term matches
                    for term in query_terms:
                        if len(term) > 2:  # Ignore short words
                            if term in value_lower:
                                score += 2
                    # Partial matches
                    if any(term in value_lower for term in query_terms if len(term) > 3):
                        score += 1

            node['relevance_score'] = score

        # Sort by relevance
        graph_data['nodes'].sort(key=lambda x: x.get('relevance_score', 0), reverse=True)

        return graph_data

    def query(self, natural_query: str, save_json: bool = True,
              use_template: bool = True) -> Dict[str, Any]:
        """Main query interface with performance monitoring"""

        start_time = time.time()

        # Check for template match
        template_match = None
        if use_template:
            template_match = self._detect_template_query(natural_query)

        if template_match:
            template_name, params = template_match
            template = self.templates[template_name]
            cypher = template['cypher']
            description = template['description']

            logger.info('Using template query for execution.')
            graph_data = self._execute_cypher(cypher, params)
        else:
            logger.info('Generating custom Cypher query.')
            cypher, description = self._generate_cypher(natural_query)

            logger.info('Executing generated query.')
            graph_data = self._execute_cypher(cypher)

        if "error" in graph_data:
            logger.error(f"Query error: {graph_data['error']}")
            elapsed = time.time() - start_time
            logger.info(f"Query completed in {elapsed:.2f}s")
            return graph_data

        count = len(graph_data['nodes'])
        rel_count = len(graph_data['relationships'])

        logger.info(f"Retrieved {count} nodes, {rel_count} relationships")

        if count > 0:
            # Rank results by relevance
            graph_data = self._rank_results(graph_data, natural_query)

            # Keep nodes that actually have positive relevance_score (use get for safety)
            #graph_data['nodes'] = [x for x in graph_data['nodes'] if x.get('relevance_score', 0) > 0]

            # # Use a set for O(1) membership checks
            # relevant_nodes = {x['id'] for x in graph_data['nodes']}

            # # Keep only relationships that connect two relevant nodes
            # graph_data['relationships'] = [
            #     x for x in graph_data['relationships']
            #     if x.get('startNode') in relevant_nodes and x.get('endNode') in relevant_nodes
            # ]

            if save_json:
                output_file = "knowledge_graph.json"
                with open(output_file, 'w', encoding='utf-8') as f:
                    json.dump(graph_data, f, indent=2, ensure_ascii=False)
                logger.info(f"Graph data saved to {output_file}")

            #logger.info('Generating AI insights.')
            #self._generate_insights(graph_data, natural_query)

            # Track successful query
            self.query_history.append({
                "natural": natural_query,
                "cypher": cypher,
                "results": count,
                "template": template_match[0] if template_match else None
            })
        else:
            logger.info('No results found. Consider refining your query and trying again.')
            self.suggest_queries()

        graph_data['suggested_queries'] = self._suggest_more_questions(natural_query, graph_data['nodes'])
        elapsed = time.time() - start_time
        logger.info(f"Query completed in {elapsed:.2f}s")

        return graph_data
    
    def _retreive_relationships(nodes: Dict, relationships: Dict) -> Dict:
        pass

    def quick_query(self, template_name: str, **params) -> Dict[str, Any]:
        """Execute pre-built query template directly"""

        if template_name not in self.templates:
            print(f"Template '{template_name}' not found.")
            print(f"Available templates: {', '.join(self.templates.keys())}")
            return {}

        template = self.templates[template_name]
        print(f"\nExecuting template: {template_name}")
        print(f"Description: {template['description']}\n")

        return self._execute_cypher(template['cypher'], params)

    def _generate_insights(self, graph_data: Dict, query: str):
        """Generate AI insights"""

        nodes = graph_data['nodes'][:15]
        rels = graph_data['relationships']

        summary = f"Query: {query}\n\n"
        summary += f"Found {len(graph_data['nodes'])} nodes, {len(rels)} relationships\n"
        summary += f"Types: {', '.join(graph_data['summary']['node_types'])}\n\n"
        summary += "Sample entities:\n"

        for node in nodes[:8]:
            label = node['labels'][0]
            props = node['properties']
            key = next((props.get(k) for k in ['symbol', 'species', 'type', 'pmc_id'] if k in props), '')
            summary += f"- {label}: {str(key)[:40]}\n"

        summary += f"\nProvide 3 concise, actionable insights for NASA researchers."

        try:
            response = self.groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": "NASA research analyst. Be concise and actionable."},
                    {"role": "user", "content": summary}
                ],
                temperature=0.3,
                max_tokens=500
            )
            print(f"\n{response.choices[0].message.content}")
        except Exception as e:
            logger.error(f"Insight generation failed: {e}")

    def suggest_queries(self):
        """Suggest queries based on schema and templates"""

        print("\nSUGGESTED QUERIES:")
        print("-" * 80)

        queries = [
            "Show me papers and their experiments",
            "Find all genes identified in experiments",
            "What organisms have been studied?",
            "Show health risks identified in papers",
            "What methods were used in experiments?",
            "Find countermeasures proposed in papers",
        ]

        # Add template-based suggestions
        if self.sample_organisms:
            queries.append(f"Find experiments studying {self.sample_organisms[0]}")
        if self.sample_conditions:
            queries.append(f"Show experiments exposed to {self.sample_conditions[0]}")
        if self.sample_genes:
            queries.append(f"What pathways are affected by {self.sample_genes[0]}?")

        for i, q in enumerate(queries, 1):
            print(f"{i}. {q}")

        print("\n" + "-" * 80)
        print("QUICK TEMPLATES:")
        print("-" * 80)
        print("Use: graph_system.quick_query('template_name', param='value')\n")
        for name, template in self.templates.items():
            print(f"  {name}: {template['description']}")
        print()

    def show_history(self):
        """Display query history"""

        if not self.query_history:
            print("No query history yet.")
            return

        print("\n" + "="*80)
        print("QUERY HISTORY")
        print("="*80 + "\n")

        for i, entry in enumerate(self.query_history, 1):
            template_info = f" [Template: {entry['template']}]" if entry['template'] else ""
            print(f"{i}. \"{entry['natural']}\"{template_info}")
            print(f"   Results: {entry['results']} nodes")
            print(f"   Cypher: {entry['cypher'][:100]}...")
            print()